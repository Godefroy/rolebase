import { BeforeCapture, DragStart, DragUpdate } from '@hello-pangea/dnd'
import { useCallback, useEffect, useRef } from 'react'

// Same as the maximum speed of @hello-pangea/dnd's auto scroll, in px per frame
const scrollSpeed = 28

// Pixels per line, for wheel events counted in lines
const lineHeight = 16

function getScrollParent(element: Element | null): HTMLElement | null {
  let parent = element?.parentElement
  while (parent) {
    const { overflowX, overflowY } = getComputedStyle(parent)
    if (/(auto|scroll)/.test(overflowX + overflowY)) return parent
    parent = parent.parentElement
  }
  return null
}

function getDraggable(draggableId: string) {
  return document.querySelector(
    `[data-rfd-draggable-id="${CSS.escape(draggableId)}"]`
  )
}

// @hello-pangea/dnd measures the droppables when a drag starts, and then only
// follows the scroll of the window and of the closest scroll container of the
// droppables (their "frame"). This hook keeps the scroll on that container
// during a drag, so that drops land where the pointer is:
// - Before the drag, the container is scrolled into view, so that its edges,
//   where the library auto scrolls, are on screen.
// - The mouse wheel scrolls the container, wherever the pointer is, instead of
//   a parent container that the library would not follow.
// - The library auto scrolls the container only while the dragged item is over
//   a droppable or while the item's center is inside the container. A tall item
//   dragged between two droppables (e.g. a meeting thread across a Tasks step)
//   gets its center past the edge before the pointer reaches it. The scroll
//   continues in that case.
// Each droppable of the drag drop context needs the same scroll container,
// scrolling on both axes if needed, and no scrolling container above it.
export default function useDragScroll() {
  const containerRef = useRef<HTMLElement | null>(null)
  const frameRef = useRef<number>()
  const isOverDroppableRef = useRef(true)

  const handleWheel = useCallback((event: WheelEvent) => {
    const container = containerRef.current
    if (!container) return
    event.preventDefault()
    const factor =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE ? lineHeight : 1
    container.scrollBy({
      left: event.deltaX * factor,
      top: event.deltaY * factor,
    })
  }, [])

  const stopScroll = useCallback(() => {
    if (frameRef.current !== undefined) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = undefined
    }
    window.removeEventListener('wheel', handleWheel, { capture: true })
    containerRef.current = null
  }, [handleWheel])

  const handleBeforeCapture = useCallback(({ draggableId }: BeforeCapture) => {
    getScrollParent(getDraggable(draggableId))?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    })
  }, [])

  const handleDragStart = useCallback(
    ({ mode, draggableId }: DragStart) => {
      stopScroll()
      const container = getScrollParent(getDraggable(draggableId))
      if (!container) return
      containerRef.current = container
      window.addEventListener('wheel', handleWheel, {
        capture: true,
        passive: false,
      })

      // Keyboard drags scroll by themselves
      if (mode !== 'FLUID') return
      isOverDroppableRef.current = true
      const scroll = () => {
        frameRef.current = requestAnimationFrame(scroll)
        // Over a droppable, the library scrolls by itself
        if (isOverDroppableRef.current) return
        const item = getDraggable(draggableId)
        if (!item) return
        const itemRect = item.getBoundingClientRect()
        const containerRect = container.getBoundingClientRect()
        const center = itemRect.top + itemRect.height / 2
        if (center > containerRect.bottom) {
          container.scrollTop += scrollSpeed
        } else if (center < containerRect.top) {
          container.scrollTop -= scrollSpeed
        }
      }
      frameRef.current = requestAnimationFrame(scroll)
    },
    [stopScroll, handleWheel]
  )

  const handleDragUpdate = useCallback(({ destination }: DragUpdate) => {
    isOverDroppableRef.current = !!destination
  }, [])

  // Stop on unmount
  useEffect(() => stopScroll, [stopScroll])

  return {
    handleBeforeCapture,
    handleDragStart,
    handleDragUpdate,
    stopScroll,
  }
}
