"use client"

import * as React from "react"

/** A natively scrolling row that a mouse can also drag. */
export function Team02Rail({
  labelledBy,
  children,
}: {
  labelledBy: string
  children: React.ReactNode
}) {
  const drag = React.useRef({ down: false, moved: false, x: 0, left: 0 })
  const stop = () => {
    drag.current.down = false
  }

  return (
    <ul
      aria-labelledby={labelledBy}
      onPointerDown={(event) => {
        // Touch and pen already scroll on their own.
        if (event.pointerType !== "mouse" || event.button !== 0) return
        drag.current = {
          down: true,
          moved: false,
          x: event.clientX,
          left: event.currentTarget.scrollLeft,
        }
      }}
      onPointerMove={(event) => {
        const state = drag.current
        if (!state.down) return
        const delta = event.clientX - state.x
        if (!state.moved && Math.abs(delta) < 6) return
        if (!state.moved) {
          state.moved = true
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        // The same sum holds in RTL, where scrollLeft counts down from zero.
        event.currentTarget.scrollLeft = state.left - delta
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onClickCapture={(event) => {
        // `detail` is 0 for a keyboard click, which no drag can have caused.
        if (!drag.current.moved || event.detail === 0) return
        event.preventDefault()
        event.stopPropagation()
        drag.current.moved = false
      }}
      className="mt-10 flex cursor-grab gap-4 overflow-x-auto px-[max(1rem,calc((100%-72rem)/2+1.5rem))] py-2 [scrollbar-width:none] select-none active:cursor-grabbing md:mt-14 md:gap-6 md:px-[max(1.5rem,calc((100%-72rem)/2+1.5rem))]"
    >
      {children}
    </ul>
  )
}
