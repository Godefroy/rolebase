import React, { useEffect, useRef } from 'react'

// Hold time and finger travel of a long press
const delay = 500
const moveTolerance = 10
// How long after the finger is lifted the end of a long press is still
// expected (the click that follows the release)
const releaseDelay = 400
// Upper bound, should the release never be seen
const maxPressEndDelay = 10000

type Handler = (event: React.MouseEvent<HTMLDivElement>) => void

// Opens the context menu of an element on a touch long press, as a right click
// does with a mouse. iOS never fires `contextmenu` on a long press, Android
// (and Chrome's device mode) does: whichever comes first, the timer or the
// native event, opens the menu once.
export function useLongPress(onContextMenu?: Handler) {
  const pending = useRef<
    | {
        timer: ReturnType<typeof setTimeout>
        pointerId: number
        x: number
        y: number
        removeListener(): void
      }
    | undefined
  >(undefined)
  // A click right after a mouse right click is a click of its own: only a
  // touch press has an end to swallow
  const lastPointerType = useRef<string | undefined>(undefined)

  const cancel = () => {
    if (!pending.current) return
    clearTimeout(pending.current.timer)
    pending.current.removeListener()
    pending.current = undefined
  }

  useEffect(() => cancel, [])

  if (!onContextMenu) return {}

  const open = (event: React.MouseEvent<HTMLDivElement>) => {
    cancel()
    if (lastPointerType.current === 'touch') swallowPressEnd()
    onContextMenu(event)
  }

  return {
    onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
      cancel()
      lastPointerType.current = event.pointerType
      if (event.pointerType !== 'touch' || !event.isPrimary) return
      const { pointerId } = event
      // A second finger anywhere starts a pinch, not a long press
      const handleOtherPointer = (other: PointerEvent) => {
        if (other.pointerId !== pointerId) cancel()
      }
      window.addEventListener('pointerdown', handleOtherPointer, true)
      pending.current = {
        timer: setTimeout(() => open(event), delay),
        pointerId,
        x: event.clientX,
        y: event.clientY,
        removeListener: () =>
          window.removeEventListener('pointerdown', handleOtherPointer, true),
      }
    },
    onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
      const press = pending.current
      if (
        press &&
        event.pointerId === press.pointerId &&
        Math.hypot(event.clientX - press.x, event.clientY - press.y) >
          moveTolerance
      ) {
        cancel()
      }
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onContextMenu: open,
  }
}

// The menu opens under the finger: the native context menu Android fires on
// a long press, and the click that ends it, land on the menu rather than on
// the node. Both are swallowed in the whole page until shortly after the
// finger is lifted, or until a new press starts.
function swallowPressEnd() {
  const swallow = (event: Event) => {
    event.preventDefault()
    event.stopPropagation()
  }
  let timer = setTimeout(() => stop(), maxPressEndDelay)
  const stop = () => {
    clearTimeout(timer)
    window.removeEventListener('contextmenu', swallow, true)
    window.removeEventListener('click', swallow, true)
    window.removeEventListener('pointerup', handleRelease, true)
    window.removeEventListener('pointercancel', handleRelease, true)
    window.removeEventListener('pointerdown', stop, true)
  }
  const handleRelease = () => {
    clearTimeout(timer)
    timer = setTimeout(stop, releaseDelay)
  }
  window.addEventListener('contextmenu', swallow, true)
  window.addEventListener('click', swallow, true)
  window.addEventListener('pointerup', handleRelease, true)
  window.addEventListener('pointercancel', handleRelease, true)
  // The long press is under way: any press from now on is a new one
  window.addEventListener('pointerdown', stop, true)
}
