"use client"

import * as React from "react"

/**
 * A button that is disabled while its call runs loses the focus, which leaves
 * keyboard users at the top of the page. This gives it back when the call ends.
 */
export function useKeepFocus(busy: boolean, fallback?: React.RefObject<HTMLElement | null>) {
  const held = React.useRef<Element | null>(null)
  React.useLayoutEffect(() => {
    if (busy) {
      held.current = document.activeElement
      return
    }
    const from = held.current
    held.current = null
    if (!(from instanceof HTMLElement) || from === document.body) return
    // A dialog takes the lost focus itself; anywhere else, somebody has moved on.
    const now = document.activeElement
    if (now && now !== document.body && (now === from || !now.contains(from))) return
    const target = from.isConnected && !from.matches(":disabled") ? from : fallback?.current
    target?.focus({ preventScroll: true })
  }, [busy, fallback])
}
