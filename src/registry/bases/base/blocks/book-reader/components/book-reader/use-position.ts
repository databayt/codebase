"use client"

import * as React from "react"

import type { Answer, PositionReport } from "./types"

/**
 * Keeps the reading box at a block, not at a distance: after any change of size
 * the same block returns to the top. Reports go out one at a time, newest wins.
 */
export function usePosition({
  area,
  layout,
  start,
  onPlace,
  report,
}: {
  area: React.RefObject<HTMLDivElement | null>
  /** Changes whenever the text may have moved. */
  layout: string
  start: string | null
  /** The block now at the top, and how far through the chapter it is (0 to 1). */
  onPlace: (blockId: string, share: number) => PositionReport | null
  report?: (place: PositionReport) => Promise<Answer>
}) {
  const box = React.useRef({
    anchor: start,
    /** Where to scroll once the block is on the page. */
    wanted: start as string | null | undefined,
    layout: "",
    set: -1,
    width: 0,
    timer: 0,
    next: null as PositionReport | null,
    sending: false,
    sent: "",
  })
  const latest = React.useRef({ onPlace, report })
  React.useEffect(() => {
    latest.current = { onPlace, report }
  })

  const blocks = React.useCallback(() => [...(area.current?.querySelectorAll<HTMLElement>("[data-block]") ?? [])], [area])

  const scrollTo = React.useCallback(
    (id: string | null) => {
      const el = area.current
      if (!el) return false
      const all = blocks()
      const at = id === null ? -1 : all.findIndex((b) => b.dataset.block === id)
      if (id !== null && at < 0) return false
      // The first block opens with the chapter's title above it.
      const target = at > 0 ? all[at] : undefined
      const down = target ? el.scrollTop + target.getBoundingClientRect().top - el.getBoundingClientRect().top : 0
      el.scrollTo({ top: down, behavior: "instant" })
      box.current.set = el.scrollTop
      return true
    },
    [area, blocks]
  )

  async function flush(leaving = false) {
    const now = box.current
    window.clearTimeout(now.timer)
    // Leaving cannot wait in line: the page may be gone by then.
    if (now.sending && !leaving) return
    now.sending = true
    while (now.next && latest.current.report) {
      const place = now.next
      now.next = null
      const state = JSON.stringify(place)
      if (state === now.sent) continue
      let sent = false
      try {
        sent = (await latest.current.report(place)).ok
      } catch {
        // Handled below, like a refusal.
      }
      if (sent) now.sent = state
      else {
        // Kept for the next move or for leaving, unless a newer one is waiting.
        now.next ??= place
        break
      }
    }
    now.sending = false
  }

  const read = React.useCallback(() => {
    const el = area.current
    if (!el) return
    const all = blocks()
    const top = el.getBoundingClientRect().top
    const found = all.findIndex((b) => b.getBoundingClientRect().bottom > top + 4)
    if (found < 0) return
    // Pictures still to come would make a short chapter longer.
    const whole = [...el.querySelectorAll("img")].every((img) => img.complete)
    const atEnd = (el.scrollTop > 0 || whole) && el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    box.current.anchor = all[found].dataset.block!
    const place = latest.current.onPlace(box.current.anchor, atEnd ? 1 : found / all.length)
    if (!place) return
    box.current.next = place
    window.clearTimeout(box.current.timer)
    box.current.timer = window.setTimeout(() => void flush(), 800)
  }, [area, blocks])

  /** Go to a block now, or when its chapter arrives. `null` is the top. */
  const go = React.useCallback((id: string | null) => {
    box.current.wanted = id
    box.current.anchor = id
  }, [])

  // Only for a pending jump or a changed layout: other renders must not move the reader.
  React.useLayoutEffect(() => {
    const now = box.current
    if (now.wanted === undefined && now.layout === layout) return
    now.layout = layout
    // A block the book no longer has is given up once the chapter is here.
    if (scrollTo(now.wanted === undefined ? now.anchor : now.wanted) || blocks().length) now.wanted = undefined
  })

  React.useEffect(() => {
    const el = area.current
    if (!el) return
    let frame = 0
    const scrolled = () => {
      // Our own scrolling, and the browser's while the box changes size, move no anchor.
      if (Math.abs(el.scrollTop - box.current.set) < 2 || el.clientWidth !== box.current.width) return
      box.current.set = -1
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(read)
    }
    box.current.width = el.clientWidth
    const observer = new ResizeObserver(() => {
      box.current.width = el.clientWidth
      scrollTo(box.current.anchor)
    })
    observer.observe(el)
    // Late pictures and fonts move the text without resizing the box.
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    el.addEventListener("scroll", scrolled, { passive: true })
    // Nothing to scroll means no scroll event will ever say the chapter is read.
    const loaded = () => el.scrollHeight <= el.clientHeight + 2 && read()
    el.addEventListener("load", loaded, true)
    const hidden = () => document.visibilityState === "hidden" && void flush(true)
    const leave = () => void flush(true)
    document.addEventListener("visibilitychange", hidden)
    window.addEventListener("pagehide", leave)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      el.removeEventListener("scroll", scrolled)
      el.removeEventListener("load", loaded, true)
      document.removeEventListener("visibilitychange", hidden)
      window.removeEventListener("pagehide", leave)
      void flush(true)
    }
  }, [area, read, scrollTo])

  React.useEffect(() => {
    const frame = requestAnimationFrame(read)
    return () => cancelAnimationFrame(frame)
  }, [layout, read])

  return { go }
}
