import { DragStart, DragUpdate } from '@hello-pangea/dnd'
import { useCallback, useEffect, useRef } from 'react'

// Same as the maximum speed of @hello-pangea/dnd's auto scroll, in px per frame
const scrollSpeed = 28

function getScrollParent(element: Element | null): HTMLElement | null {
  let parent = element?.parentElement
  while (parent) {
    const { overflowY } = getComputedStyle(parent)
    if (overflowY === 'auto' || overflowY === 'scroll') return parent
    parent = parent.parentElement
  }
  return null
}

// @hello-pangea/dnd auto scrolls a scroll container (other than the window)
// only while the dragged item is over a droppable or while the item's center
// is inside the container. A tall item dragged downwards between two
// droppables (e.g. across a meeting step without droppable) gets its center
// past the bottom edge while the pointer is still near it, and the scroll
// stops before the next droppable. This hook keeps scrolling in that case.
export default function useDragScrollFallback() {
  const frameRef = useRef<number>()
  const isOverDroppableRef = useRef(true)

  const stopScroll = useCallback(() => {
    if (frameRef.current === undefined) return
    cancelAnimationFrame(frameRef.current)
    frameRef.current = undefined
  }, [])

  const handleDragStart = useCallback(
    ({ mode, source, draggableId }: DragStart) => {
      stopScroll()
      // Keyboard drags scroll by themselves
      if (mode !== 'FLUID') return

      const droppable = document.querySelector(
        `[data-rfd-droppable-id="${CSS.escape(source.droppableId)}"]`
      )
      const container = getScrollParent(droppable)
      if (!container) return
      const draggableSelector = `[data-rfd-draggable-id="${CSS.escape(
        draggableId
      )}"]`
      isOverDroppableRef.current = true

      const scroll = () => {
        frameRef.current = requestAnimationFrame(scroll)
        // Over a droppable, the library scrolls by itself
        if (isOverDroppableRef.current) return
        const item = document.querySelector(draggableSelector)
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
    [stopScroll]
  )

  const handleDragUpdate = useCallback(({ destination }: DragUpdate) => {
    isOverDroppableRef.current = !!destination
  }, [])

  // Stop scrolling on unmount
  useEffect(() => stopScroll, [stopScroll])

  return { handleDragStart, handleDragUpdate, stopScroll }
}
