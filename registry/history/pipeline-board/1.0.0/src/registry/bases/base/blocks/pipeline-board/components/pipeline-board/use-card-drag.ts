"use client"

import * as React from "react"

/**
 * Dragging with a mouse or pen, from a handle. Touch is left to scrolling: the
 * Move menu on each card does the same thing.
 */
export function useCardDrag(onDrop: (cardId: string, stageId: string) => void) {
  const board = React.useRef<HTMLDivElement>(null)
  const start = React.useRef<{ id: string; x: number; y: number } | null>(null)
  const target = React.useRef<string | null>(null)
  const [drag, setDrag] = React.useState<{ id: string; over: string | null } | null>(null)

  function stop() {
    start.current = null
    target.current = null
    setDrag(null)
  }

  React.useEffect(() => {
    if (!drag) return
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && stop()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [drag])

  const handle = (id: string) => ({
    onPointerDown(event: React.PointerEvent<HTMLElement>) {
      if (event.button !== 0 || event.pointerType === "touch") return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      start.current = { id, x: event.clientX, y: event.clientY }
    },
    onPointerMove(event: React.PointerEvent<HTMLElement>) {
      const from = start.current
      const root = board.current
      if (!from || !root) return
      if (!drag && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 6) return
      // Scrolls a wide board near its edges. `scrollBy` is physical, so it suits both directions.
      const box = root.getBoundingClientRect()
      if (event.clientX < box.left + 40) root.scrollBy({ left: -16 })
      else if (event.clientX > box.right - 40) root.scrollBy({ left: 16 })
      const column = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-stage]")
      target.current = column && root.contains(column) ? column.dataset.stage! : null
      setDrag({ id: from.id, over: target.current })
    },
    onPointerUp() {
      if (start.current && target.current) onDrop(start.current.id, target.current)
      stop()
    },
    onPointerCancel: stop,
    onLostPointerCapture: stop,
  })

  return { board, drag, handle }
}
