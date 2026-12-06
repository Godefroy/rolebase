import * as d3 from 'd3'
import { ZoomTransform } from 'd3'
import EventEmitter from 'eventemitter3'
import debounce from 'lodash.debounce'
import throttle from 'lodash.throttle'
import settings from '../settings'
import {
  Bounds,
  Data,
  GraphEvents,
  GraphLayoutKind,
  GraphParams,
  NodeData,
  NodeShape,
  NodeType,
  Position,
  RootElement,
  TreeLink,
  VisibleNodes,
  ZoomFocusCircleScale,
} from '../types'
import { computeVisibleNodes } from './culling'
import { isConstrainedDevice, pixelRatio } from '../helpers/device'

const defaultFocusCrop: Position = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}

// A focused circle is framed on its own size, never below a floor: a small
// circle would otherwise fill the screen on its own. The free space around it
// comes from the framing margin (see fitRatio).
const defaultFocusCircleScale: ZoomFocusCircleScale = (node) =>
  Math.max(200, node.r)

export type GraphEmitterEvents = {
  zoomPosition: [ZoomTransform]
  zoomScale: [number]
  zoom: [ZoomTransform]
  // A wheel left to the page scroll (scrollable graph, no Ctrl/Cmd)
  wheelScroll: void
  resize: void
  nodesData: [NodeData[]]
  visibleNodes: [VisibleNodes]
  selectCircle: [string | undefined]
  // Background color shown behind the graph while moved nodes are hidden
  // during a select-relayout animation (the focus circle parent color)
  repositioningBg: [string | undefined]
}

export abstract class Graph<
  InputData = any,
> extends EventEmitter<GraphEmitterEvents> {
  public d3Root: d3.Selection<RootElement, NodeData, null, undefined>
  public zoomDisabled = false
  public inputData: InputData | undefined
  public root: NodeData | undefined
  public nodes: NodeData[] = []
  // How the current nodes were placed (drives culling and rendering)
  public layoutKind: GraphLayoutKind = GraphLayoutKind.Pack
  // Bounding box of the whole layout
  public layoutBounds: Bounds = { x0: 0, y0: 0, x1: 0, y1: 0 }
  // Center and radius framing the whole layout
  public layoutFocus: { x: number; y: number; r: number } = { x: 0, y: 0, r: 0 }
  // Box framing the whole layout (used when it is not square, e.g. a tree)
  public layoutFocusBox: Bounds = { x0: 0, y0: 0, x1: 0, y1: 0 }
  // Edges between nodes (hierarchical views)
  public layoutLinks: TreeLink[] = []
  // Subset of nodes currently mounted in the DOM (windowing)
  public visibleNodes: VisibleNodes = {
    nodes: [],
    titles: [],
    links: [],
    titleVisibility: new Map(),
    cullScale: 1,
    levelHiddenIds: new Set(),
    nameHiddenIds: new Set(),
    criticalScales: [],
  }
  // Ids of nodes added by the last data update (they animate on enter)
  public enteringIds = new Set<string>()
  // Ids of nodes that moved on a select-relayout: hidden during the enter
  // animation (except the focused circle) so they don't each promote a GPU
  // layer while transitioning to their new position
  public repositionedIds = new Set<string>()
  // Ids of the edges whose path changed on the last data update, or that it
  // added. An edge cannot morph from one shape to another, so it is drawn at
  // its arrival geometry and kept hidden until the nodes have moved there.
  // Edges the update left alone stay visible (see CirclesGraph.updateData).
  public movingLinkIds = new Set<string>()
  public selectedCircleId?: string
  // Members are visible at any zoom scale (e.g. Members view)
  public showAllMembers = false
  // Members and deep circles are visible at any zoom scale (e.g. export)
  public showAllNodes = false
  public width: number
  public height: number
  public zoomTransform = new ZoomTransform(1, 0, 0)
  protected zoomBehaviour: d3.ZoomBehavior<RootElement, any>
  protected focusCircleScale: ZoomFocusCircleScale
  public focusCrop: Position
  protected focusOffsetX: number
  protected focusOffsetY: number
  private unmounted = false
  private removeMouseUpForwarding?: () => void
  private lastCullTransform: ZoomTransform | undefined
  private cullRequest: number | undefined
  // Last programmatic focus, replayed against the new size when a resize
  // interrupts its animation (e.g. opening the side panel resizes the graph)
  // Member selected in the selected circle: the zoom keeps it readable
  public selectedMemberId: string | undefined
  private lastFocusNodeId: string | undefined
  private lastFocusAdaptScale = false
  private lastFocusTime = -Infinity

  constructor(
    public element: RootElement,
    public params: GraphParams
  ) {
    super()

    // Params
    const { width, height, focusCrop, focusCircleScale } = this.params
    this.width = width
    this.height = height
    this.zoomDisabled = params.zoomDisabled || false
    this.showAllNodes = params.showAllNodes || false
    this.focusCircleScale = focusCircleScale || defaultFocusCircleScale
    this.focusCrop = focusCrop || defaultFocusCrop
    this.focusOffsetX = getFocusOffsetX(width, focusCrop || defaultFocusCrop)
    this.focusOffsetY = getFocusOffsetY(height, focusCrop || defaultFocusCrop)

    // D3 root selection
    this.d3Root = d3.select<RootElement, NodeData>(element)

    // Zoom
    this.zoomBehaviour = d3
      .zoom<RootElement, any>()
      .filter((event) => {
        if (this.zoomDisabled) return false
        // A scrollable graph leaves the wheel and the one-finger swipe to the
        // page: zoom takes Ctrl/Cmd (or a pinch), panning by touch two fingers
        if (this.params.scrollable) {
          if (event.type === 'wheel' && !event.ctrlKey && !event.metaKey) {
            this.emit('wheelScroll')
            return false
          }
          if (event.type === 'touchstart' && event.touches.length < 2) {
            return false
          }
        }
        // Only the primary button pans: a right click opens the context menu
        // (d3-zoom's default button check is replaced by this filter)
        if (event.button) return false
        // A gesture started on the minimap belongs to the minimap: it moves
        // the view on its own (the wheel still zooms the graph under it)
        if (
          event.type !== 'wheel' &&
          (event.target as Element | null)?.closest?.('.rb-graph-minimap')
        ) {
          return false
        }
        // Leave Ctrl/Cmd + mousedown on a node to the nodes drag & drop
        // (otherwise d3-zoom stops the event propagation and pans instead)
        const { onCircleMove, onMemberMove } = this.params.events
        if (
          (onCircleMove || onMemberMove) &&
          event.type === 'mousedown' &&
          (event.ctrlKey || event.metaKey) &&
          (event.target as Element | null)?.closest?.('.node')
        ) {
          return false
        }
        return true
      })
      .scaleExtent(settings.zoom.scaleExtent as [number, number])
      // On constrained devices, suppress per-node CSS transitions while the
      // view is actively panning/zooming (interactive gestures and programmatic
      // transitions both fire start/end). Without this, properties derived from
      // the zoom scale (member/title opacity) re-trigger a transition on every
      // frame, keeping one GPU layer promoted per node for the whole gesture.
      .on('start.transitions', () => {
        if (isConstrainedDevice) {
          this.element?.classList.add('rb-graph-zooming')
        }
      })
      .on('end.transitions', () => {
        if (isConstrainedDevice) {
          this.element?.classList.remove('rb-graph-zooming')
        }
      })
      // Sizes kept constant on screen (member names, top titles) follow the
      // scale of the last culling pass: catch up once the gesture ends
      .on('end.cull', () => {
        if (this.unmounted) return
        const last = this.lastCullTransform
        if (last && last.k !== this.zoomTransform.k) this.scheduleCull()
      })
      .on('zoom', (event: d3.D3ZoomEvent<RootElement, any>) => {
        if (this.unmounted) return
        const hasMoved =
          this.zoomTransform.x !== event.transform.x ||
          this.zoomTransform.y !== event.transform.y
        const hasScaled = this.zoomTransform.k !== event.transform.k
        this.zoomTransform = event.transform
        if (hasMoved) {
          this.emit('zoomPosition', event.transform)
        }
        if (hasScaled) {
          this.emit('zoomScale', event.transform.k)
          this.updatePanExtentDebounced()
        }
        if (hasMoved || hasScaled) {
          this.emit('zoom', event.transform)
          this.checkCullOnZoom()
        }
      })
    this.d3Root.call(this.zoomBehaviour)

    this.forwardSwallowedMouseUp()
  }

  // d3-zoom swallows the mouse events of the gesture it handles: while
  // dragging it listens on the window in the capture phase and stops their
  // propagation, so the mouseup ending a click in the graph never reaches the
  // document. Anything listening there for a click outside itself (a menu, a
  // popover) then stays open. Forward the swallowed mouseup to the document.
  private forwardSwallowedMouseUp() {
    const element = this.element
    if (!element || typeof window === 'undefined') return

    let inGraph = false
    let swallowed = false

    const onMouseDown = () => {
      inGraph = true
    }

    // Registered before d3-zoom's own window listener (it adds one on each
    // mousedown), so this runs first whatever the gesture.
    const onWindowMouseUp = (event: MouseEvent) => {
      if (!inGraph) return
      inGraph = false
      swallowed = true
      // The document listeners run right after this one: forward a copy only
      // if the event never got to them.
      setTimeout(() => {
        if (!swallowed) return
        swallowed = false
        document.dispatchEvent(
          new MouseEvent('mouseup', {
            bubbles: false,
            clientX: event.clientX,
            clientY: event.clientY,
            button: event.button,
          })
        )
      })
    }

    const onDocumentMouseUp = () => {
      swallowed = false
    }

    element.addEventListener('mousedown', onMouseDown, true)
    window.addEventListener('mouseup', onWindowMouseUp, true)
    document.addEventListener('mouseup', onDocumentMouseUp, true)

    this.removeMouseUpForwarding = () => {
      element.removeEventListener('mousedown', onMouseDown, true)
      window.removeEventListener('mouseup', onWindowMouseUp, true)
      document.removeEventListener('mouseup', onDocumentMouseUp, true)
    }
  }

  // Replace the event handlers. Subclasses narrow them: CirclesGraph drops the
  // ones its view disables, so the handlers the graph really answers to stay
  // the single source of truth (the shortcuts modal reads them).
  setEvents(events: GraphEvents) {
    this.params.events = events
  }

  destroy() {
    this.unmounted = true
    this.d3Root.on('.zoom', null)
    this.removeMouseUpForwarding?.()
    if (this.cullRequest !== undefined) {
      cancelAnimationFrame(this.cullRequest)
    }
    // Remove listeners
    this.removeAllListeners()
  }

  updateData(data: InputData) {
    this.inputData = data
  }

  selectCircle(id: string | undefined, memberId?: string) {
    this.selectedMemberId = memberId
    this.selectedCircleId = id
    this.emit('selectCircle', id)
    if (id) {
      this.focusNodeId(id, true)
    }
  }

  // Visible (cropped) area: the graph minus what a panel covers
  get cropWidth() {
    return this.width - this.focusCrop.left - this.focusCrop.right
  }

  get cropHeight() {
    return this.height - this.focusCrop.top - this.focusCrop.bottom
  }

  // Min size of the visible (cropped) area
  get graphMinSize() {
    return Math.min(this.cropWidth, this.cropHeight)
  }

  // Scale at which the whole layout fits in the visible area. Both dimensions
  // are used: a tree is much wider than it is tall, and fitting it to a single
  // radius would shrink it to a sliver.
  get fitScale() {
    const { x0, y0, x1, y1 } = this.layoutBounds
    const width = x1 - x0
    const height = y1 - y0
    if (width <= 0 || height <= 0) return 1
    return Math.min(this.cropWidth / width, this.cropHeight / height)
  }

  // Applied to a scale that frames something (the whole layout, a circle), so
  // settings.zoom.fitMargin is left free on each side of the visible area
  get fitRatio() {
    return this.zoomDisabled ? 1 : 1 - settings.zoom.fitMargin * 2
  }

  // Zoom bounds of the current layout: below the min there is nothing left to
  // make out, above the max nothing left to read.
  get scaleExtent(): [number, number] {
    const [minScale, maxScale] = settings.zoom.scaleExtent

    // A hierarchical view is bounded by its own framing: its cards have a
    // fixed size, so the whole chart is already as small as it is readable,
    // and a card fills the screen at the max scale. The min never goes above
    // the scale a card is focused at, or a small chart could not zoom out.
    if (this.layoutKind === GraphLayoutKind.Tree) {
      const { focusScale, minScaleRatio, maxScale: treeMax } = settings.tree
      return [Math.min(this.fitScale * minScaleRatio, focusScale), treeMax]
    }

    // A packing nests down to tiny circles, so it keeps the default minimum,
    // lowered when the layout only fits on screen below it
    return [Math.min(minScale, this.fitScale), maxScale]
  }

  // Bound applied to a programmatic zoom. A graph without gestures (an export
  // frame, a preview) has no reading bound to hold: it frames exactly what it
  // is given, like the static rendering of the same chart does.
  get maxScale() {
    return this.zoomDisabled ? Infinity : this.scaleExtent[1]
  }

  // Recompute the set of visible nodes (windowing)
  cull() {
    if (this.unmounted || !this.root) return
    this.lastCullTransform = this.zoomTransform
    this.visibleNodes = computeVisibleNodes({
      root: this.root,
      layout: this.layoutKind,
      links: this.layoutLinks,
      transform: this.zoomTransform,
      width: this.width,
      height: this.height,
      graphMinSize: this.graphMinSize,
      showAllMembers: this.showAllMembers,
      showAllNodes: this.showAllNodes,
      // Cull more aggressively on high-DPR/touch devices (see culling.ts)
      pixelRatio,
    })
    this.emit('visibleNodes', this.visibleNodes)
  }

  // Schedule a culling pass on next frame (coalesces multiple calls)
  scheduleCull() {
    if (this.cullRequest !== undefined) return
    this.cullRequest = requestAnimationFrame(() => {
      this.cullRequest = undefined
      this.cull()
    })
  }

  // Recompute culling when the view has moved enough since the last pass
  private checkCullOnZoom() {
    const last = this.lastCullTransform
    if (!last) {
      this.scheduleCull()
      return
    }
    const { recullScaleRatio, recullPanRatio } = settings.culling
    const { x, y, k } = this.zoomTransform
    const scaleRatio = k > last.k ? k / last.k : last.k / k
    const panExtent = Math.max(this.width, this.height) * recullPanRatio
    if (
      scaleRatio > recullScaleRatio ||
      Math.abs(x - last.x) > panExtent ||
      Math.abs(y - last.y) > panExtent ||
      // Zoom scale crossed a visibility threshold of children of a circle
      this.visibleNodes.criticalScales.some(
        (scale) => (last.k - scale) * (k - scale) < 0
      )
    ) {
      this.scheduleCull()
    }
  }

  // Apply the zoom bounds and the pan extent of the current layout and size
  updateZoomExtent() {
    this.zoomBehaviour.scaleExtent(this.scaleExtent)
    this.updatePanExtent()
  }

  // Extent the view can pan over: the layout box, widened on each side by half
  // the visible area. An edge of the layout can be brought to the middle of
  // that area and never further, wherever the layout sits in its coordinates.
  updatePanExtent() {
    const {
      focusCrop: { top, right, bottom, left },
      layoutBounds: { x0, y0, x1, y1 },
      zoomTransform: { k },
    } = this
    const { panMarginRatio } = settings.zoom
    const marginX = (this.cropWidth * panMarginRatio) / k
    const marginY = (this.cropHeight * panMarginRatio) / k

    // d3 constrains the whole element, so what a panel covers is added back to
    // the extent: the bound applies to the visible area, not to the element
    this.zoomBehaviour?.translateExtent([
      [x0 - marginX - left / k, y0 - marginY - top / k],
      [x1 + marginX + right / k, y1 + marginY + bottom / k],
    ])
  }

  updatePanExtentDebounced = debounce(this.updatePanExtent, 50)

  getDragEventPosition(event: d3.D3DragEvent<SVGGElement, Data, Element>) {
    const { x, y, k } = this.zoomTransform
    return {
      x: (event.sourceEvent.offsetX - x) / k,
      y: (event.sourceEvent.offsetY - y) / k,
    }
  }

  // Zoom to coordinates, framing a circle of the given radius
  zoomTo(x: number, y: number, radius = 0, instant = false) {
    const scale = radius
      ? Math.min(
          this.maxScale,
          (this.graphMinSize * this.fitRatio) / (radius * 2)
        )
      : this.zoomTransform.k

    this.zoomToScale(x, y, scale, instant)
  }

  // Zoom to a given scale on a point of the visible (cropped) area.
  // `verticalRatio` places that point in the area: centered by default.
  zoomToScale(
    x: number,
    y: number,
    scale: number,
    instant = false,
    verticalRatio = 0.5
  ) {
    const k = Math.min(this.maxScale, scale)

    const cropHeight = this.cropHeight
    const offsetY =
      verticalRatio === 0.5
        ? this.focusOffsetY
        : cropHeight * verticalRatio + this.focusCrop.top

    const transform = new ZoomTransform(
      k,
      -x * k + this.focusOffsetX,
      -y * k + offsetY
    )

    // Apply synchronously when instant
    if (instant) {
      this.d3Root.call(this.zoomBehaviour.transform, transform)
      return
    }

    this.d3Root
      .transition()
      .duration(settings.zoom.duration)
      .ease(settings.zoom.transition)
      .call(this.zoomBehaviour.transform, transform)
  }

  // Put a point of the layout at the centre of the visible (cropped) area,
  // keeping the current scale. Instant, so a drag follows the pointer. The
  // point is held inside the layout box, the area the pan extent covers.
  centerOn(x: number, y: number) {
    const { x0, y0, x1, y1 } = this.layoutBounds
    const { k } = this.zoomTransform
    const centerX = Math.min(Math.max(x, x0), x1)
    const centerY = Math.min(Math.max(y, y0), y1)

    this.d3Root.call(
      this.zoomBehaviour.transform,
      new ZoomTransform(
        k,
        -centerX * k + this.focusOffsetX,
        -centerY * k + this.focusOffsetY
      )
    )
  }

  // Zoom to fit a box in the visible (cropped) area. Unlike zoomTo, which
  // fits a radius in the smallest dimension, this uses both dimensions: a tree
  // is much wider than it is tall and would otherwise stay tiny.
  zoomToBox(box: Bounds, instant = false) {
    const width = box.x1 - box.x0
    const height = box.y1 - box.y0
    if (width <= 0 || height <= 0) return

    const { cropWidth, cropHeight } = this

    this.zoomToScale(
      (box.x0 + box.x1) / 2,
      (box.y0 + box.y1) / 2,
      Math.min(cropWidth / width, cropHeight / height) * this.fitRatio,
      instant
    )
  }

  // Conserve center on window resize
  resize = throttle((width: number, height: number, focusCrop?: Position) => {
    if (this.unmounted) return
    focusCrop = focusCrop || defaultFocusCrop

    const focusOffsetX = getFocusOffsetX(width, focusCrop)
    const focusOffsetY = getFocusOffsetY(height, focusCrop)

    // Compute scale change ratio
    const prevCropWidth = this.cropWidth
    const prevCropHeight = this.cropHeight
    const cropWidth = width - focusCrop.left - focusCrop.right
    const cropHeight = height - focusCrop.top - focusCrop.bottom
    const scaleRatio =
      Math.min(cropWidth, cropHeight) / Math.min(prevCropWidth, prevCropHeight)

    const transform = new ZoomTransform(
      // Change scale to keep framing
      this.zoomTransform.k * scaleRatio,
      // Reposition
      (this.zoomTransform.x - this.focusOffsetX) * scaleRatio + focusOffsetX,
      (this.zoomTransform.y - this.focusOffsetY) * scaleRatio + focusOffsetY
    )

    this.width = width
    this.height = height
    this.focusCrop = focusCrop
    this.focusOffsetX = focusOffsetX
    this.focusOffsetY = focusOffsetY

    // Both bounds are relative to the visible area, which just changed
    this.updateZoomExtent()

    // If a focus is still animating, this resize was likely caused by the same
    // action (e.g. selecting a circle opens the side panel and resizes the
    // graph). Recompute the focus against the new size so it stays centered,
    // instead of preserving the now-stale framing.
    if (Date.now() - this.lastFocusTime < settings.zoom.duration) {
      this.focusNodeId(this.lastFocusNodeId, this.lastFocusAdaptScale)
    } else {
      this.d3Root
        .transition()
        .duration(settings.zoom.duration)
        .ease(settings.zoom.transition)
        .call(this.zoomBehaviour.transform, transform)
    }

    this.emit('resize')
    this.scheduleCull()
  }, 500)

  // Frame a tree card: always the same scale, since every card has the same
  // size, and placed high so the roles hanging under it stay in view
  focusCard(node: NodeData, instant?: boolean) {
    this.zoomToScale(
      node.x,
      node.y,
      settings.tree.focusScale,
      instant,
      settings.tree.focusVerticalRatio
    )
  }

  // Zoom on a node
  focusNode(node: NodeData, adaptScale?: boolean, instant?: boolean) {
    if (!node.r) return
    if (
      adaptScale &&
      this.layoutKind === GraphLayoutKind.Tree &&
      !this.params.focusCircleScale
    ) {
      this.focusCard(node, instant)
      return
    }
    if (!adaptScale) {
      this.zoomTo(node.x, node.y, 0, instant)
      return
    }
    const scale = this.circleFocusScale(node)

    // A member selected in a big circle would end up a speck when framing the
    // whole circle: zoom on the member instead, as far out as it stays readable
    const member = this.selectedMemberNode(node)
    const { minScreenDiameter } = settings.memberFocus
    if (member && member.r * 2 * scale < minScreenDiameter) {
      this.zoomToScale(
        member.x,
        member.y,
        minScreenDiameter / (member.r * 2),
        instant
      )
      return
    }
    this.zoomToScale(node.x, node.y, scale, instant)
  }

  // Scale framing a circle, never below the scale at which it opens
  circleFocusScale(node: NodeData) {
    const radius = this.focusCircleScale(node)
    return Math.min(
      this.maxScale,
      Math.max(
        this.openScale(node),
        (this.graphMinSize * this.fitRatio) / (radius * 2)
      )
    )
  }

  // Node of the selected member among the direct members of a circle
  private selectedMemberNode(node: NodeData): NodeData | undefined {
    const memberId = this.selectedMemberId
    if (!memberId || this.layoutKind === GraphLayoutKind.Tree) return
    for (const child of node.children ?? []) {
      if (child.data.type !== NodeType.MembersCircle) continue
      const member = child.children?.find((m) => m.data.entityId === memberId)
      if (member) return member
    }
  }

  // Smallest zoom scale at which a circle shows its content rather than its
  // centered title (same threshold as the culling), with a small margin. The
  // framing radius of a small circle can leave it below that scale on a small
  // screen, showing only its name.
  openScale(node: NodeData) {
    const { threshold } = settings.titles
    return ((threshold * this.graphMinSize) / (node.r * 2)) * 1.05
  }

  // Zoom on a node
  focusNodeId(nodeId?: string, adaptScale?: boolean, instant?: boolean) {
    if (!this.nodes || this.nodes.length === 0) return

    // No node given: frame the whole layout. Falling back to the biggest node
    // would centre a flat view on whichever circle happens to be the largest,
    // and a tree has no biggest card at all.
    if (!nodeId) {
      this.lastFocusNodeId = undefined
      this.lastFocusAdaptScale = adaptScale || false
      this.lastFocusTime = Date.now()
      if (this.layoutKind === GraphLayoutKind.Tree) {
        this.zoomToBox(this.layoutFocusBox, instant)
      } else {
        const { x, y, r } = this.layoutFocus
        this.zoomTo(
          x,
          y,
          adaptScale ? this.focusCircleScale({ r } as NodeData) : 0,
          instant
        )
      }
      return
    }

    const node = this.nodes.find((n) => n.data.id === nodeId)

    if (!node) return
    // Remember the request so a resize that interrupts the animation can
    // recompute it against the new dimensions (see resize)
    this.lastFocusNodeId = nodeId
    this.lastFocusAdaptScale = adaptScale || false
    this.lastFocusTime = Date.now()
    this.focusNode(node, adaptScale, instant)
  }

  focusNodeIdAfterData(
    nodeId?: string,
    adaptScale?: boolean,
    instant?: boolean
  ) {
    this.once('nodesData', () => this.focusNodeId(nodeId, adaptScale, instant))
  }

  // Box of a node in the viewport, at the current zoom, to anchor UI on it
  // (e.g. the org chart tour). Undefined when the layout has no such node.
  getNodeClientRect(nodeId: string): NodeClientRect | undefined {
    const node = this.nodes.find((n) => n.data.id === nodeId)
    // No element once the graph is destroyed (e.g. switching to another view)
    if (!node || !this.element) return
    const { x, y, k } = this.zoomTransform
    const bounds = this.element.getBoundingClientRect()
    const isRect = node.shape === NodeShape.Rect
    const width = (isRect ? node.w : node.r * 2) * k
    const height = (isRect ? node.h : node.r * 2) * k
    return {
      left: bounds.left + x + node.x * k - width / 2,
      top: bounds.top + y + node.y * k - height / 2,
      width,
      height,
      round: !isRect,
    }
  }
}

export interface NodeClientRect {
  left: number
  top: number
  width: number
  height: number
  // Circle node: the box frames a disc
  round: boolean
}

const getFocusOffsetX = (width: number, focusCrop: Position) =>
  (width - focusCrop.left - focusCrop.right) / 2 + focusCrop.left

const getFocusOffsetY = (height: number, focusCrop: Position) =>
  (height - focusCrop.top - focusCrop.bottom) / 2 + focusCrop.top
