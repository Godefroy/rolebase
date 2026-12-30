import { DragStart, DragUpdate } from '@hello-pangea/dnd'
import { useCallback, useEffect, useRef } from 'react'

// Same values as the auto scroll of @hello-pangea/dnd
const maxScrollSpeed = 28 // px per frame
const startScrollAt = 0.25 // of the container height, from an edge
const maxScrollAt = 0.05

function isScrollContainer(element: Element) {
  const { overflowX, overflowY } = getComputedStyle(element)
  return /(auto|scroll)/.test(overflowX + overflowY)
}

// Closest ancestor with an auto or scroll overflow, as the library finds it
function getScrollParent(element: Element | null): HTMLElement | null {
  let parent = element?.parentElement
  while (parent) {
    if (isScrollContainer(parent)) return parent
    parent = parent.parentElement
  }
  return null
}

// Closest ancestor that actually scrolls vertically
function getVerticalScrollParent(element: Element | null): HTMLElement | null {
  let parent = element?.parentElement
  while (parent) {
    const { overflowY } = getComputedStyle(parent)
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      parent.scrollHeight > parent.clientHeight + 1
    ) {
      return parent
    }
    parent = parent.parentElement
  }
  return null
}

function getDraggable(draggableId: string) {
  return document.querySelector(
    `[data-rfd-draggable-id="${CSS.escape(draggableId)}"]`
  )
}

// Speed to scroll a container, from the distance of the dragged item's center
// to the container's edge, as the library does
function getScrollSpeed(distance: number, height: number) {
  const startAt = height * startScrollAt
  const maxAt = height * maxScrollAt
  if (distance > startAt) return 0
  if (distance <= maxAt) return maxScrollSpeed
  const percentage = (startAt - distance) / (startAt - maxAt)
  return Math.max(1, Math.ceil(maxScrollSpeed * percentage ** 2))
}

// Override the window scroll offsets read by the library
function overrideWindowScroll(getOffset: () => { x: number; y: number }) {
  const properties = ['pageXOffset', 'pageYOffset', 'scrollX', 'scrollY']
  const descriptors = properties.map((property) =>
    Object.getOwnPropertyDescriptor(window, property)
  )
  const real = { x: window.scrollX, y: window.scrollY }
  properties.forEach((property) => {
    const axis = property.endsWith('X') || property === 'pageXOffset'
    Object.defineProperty(window, property, {
      configurable: true,
      get: () => (axis ? real.x + getOffset().x : real.y + getOffset().y),
    })
  })
  return () => {
    properties.forEach((property, i) => {
      const descriptor = descriptors[i]
      if (descriptor) {
        Object.defineProperty(window, property, descriptor)
      } else {
        delete (window as any)[property]
      }
    })
  }
}

// @hello-pangea/dnd measures the droppables when a drag starts. Then it only
// follows the scroll of the window and of one scroll container: the closest
// one of the droppables (their "frame"), and it auto scrolls only these two.
//
// This hook handles the vertical scroll container above the frame, e.g. the
// meeting page above the horizontal scroll container of a tasks kanban:
// - Its scroll is reported to the library as a window scroll, which moves the
//   droppables the same way, so they stay measured where they are.
// - It auto scrolls near its top and bottom edges, like the library does.
//
// When the frame is the vertical scroll container (e.g. meeting threads), the
// library auto scrolls it only while the dragged item is over a droppable or
// while the item's center is inside the container. A tall item dragged between
// two droppables gets its center past the edge before the pointer reaches it.
// The hook keeps scrolling in that case.
export default function useDragScroll() {
  const frameRef = useRef<number | undefined>(undefined)
  const isOverDroppableRef = useRef(true)
  const cleanupRef = useRef<() => void | undefined>(undefined)

  const stopScroll = useCallback(() => {
    if (frameRef.current !== undefined) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = undefined
    }
    cleanupRef.current?.()
    cleanupRef.current = undefined
  }, [])

  const handleDragStart = useCallback(
    ({ mode, draggableId }: DragStart) => {
      stopScroll()
      const draggable = getDraggable(draggableId)
      const frame = getScrollParent(draggable)
      const container = getVerticalScrollParent(draggable)
      if (!container) return
      // Container above the frame, not followed by the library
      const isAboveFrame = !!frame && frame !== container

      if (isAboveFrame) {
        const initial = { x: container.scrollLeft, y: container.scrollTop }
        const restoreWindowScroll = overrideWindowScroll(() => ({
          x: container.scrollLeft - initial.x,
          y: container.scrollTop - initial.y,
        }))
        const handleScroll = () => window.dispatchEvent(new Event('scroll'))
        container.addEventListener('scroll', handleScroll, { passive: true })
        cleanupRef.current = () => {
          container.removeEventListener('scroll', handleScroll)
          restoreWindowScroll()
        }
      }

      // Keyboard drags scroll by themselves
      if (mode !== 'FLUID') return
      isOverDroppableRef.current = true

      const scroll = () => {
        frameRef.current = requestAnimationFrame(scroll)
        // Over a droppable, the library scrolls its frame by itself
        if (!isAboveFrame && isOverDroppableRef.current) return
        const item = getDraggable(draggableId)
        if (!item) return
        const itemRect = item.getBoundingClientRect()
        const rect = container.getBoundingClientRect()
        const center = itemRect.top + itemRect.height / 2
        if (isAboveFrame) {
          const toTop = center - rect.top
          const toBottom = rect.bottom - center
          if (toBottom < toTop) {
            container.scrollTop += getScrollSpeed(toBottom, rect.height)
          } else {
            container.scrollTop -= getScrollSpeed(toTop, rect.height)
          }
        } else if (center > rect.bottom) {
          container.scrollTop += maxScrollSpeed
        } else if (center < rect.top) {
          container.scrollTop -= maxScrollSpeed
        }
      }
      frameRef.current = requestAnimationFrame(scroll)
    },
    [stopScroll]
  )

  const handleDragUpdate = useCallback(({ destination }: DragUpdate) => {
    isOverDroppableRef.current = !!destination
  }, [])

  // Stop on unmount
  useEffect(() => stopScroll, [stopScroll])

  return { handleDragStart, handleDragUpdate, stopScroll }
}
