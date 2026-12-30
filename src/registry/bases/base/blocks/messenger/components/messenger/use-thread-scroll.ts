"use client"

import * as React from "react"

import type { Row } from "./logic"

const NEAR = 48

/**
 * Keeps the view where the reader left it. At the bottom it follows new
 * messages; anywhere else it holds the first visible message still, whether
 * history lands above it or a reply lands below.
 */
export function useThreadScroll(conversationId: string, rows: Row[]) {
  const box = React.useRef<HTMLDivElement>(null)
  const end = React.useRef<HTMLDivElement>(null)
  const at = React.useRef({ conversation: "", bottom: true, key: "", offset: 0 })
  // The last message there was when the reader scrolled up.
  const [away, setAway] = React.useState<{ conversation: string; key: string } | null>(null)
  const [onScreen, setOnScreen] = React.useState(false)

  // Unsent messages sit at the end, so "new" is counted among the delivered ones.
  const delivered = rows.filter((row) => !row.pending)
  const lastKey = delivered.length ? delivered[delivered.length - 1].key : ""
  const sentKeys = React.useRef(new Set<string>())

  function remember() {
    const node = box.current
    if (!node) return
    const bottom = node.scrollHeight - node.scrollTop - node.clientHeight < NEAR
    const top = node.getBoundingClientRect().top
    const anchor = [...node.querySelectorAll<HTMLElement>("[data-key]")].find(
      (el) => el.getBoundingClientRect().bottom > top
    )
    at.current = {
      conversation: conversationId,
      bottom,
      key: anchor?.dataset.key ?? "",
      offset: anchor ? anchor.getBoundingClientRect().top - top : 0,
    }
    setAway((held) => {
      if (bottom) return null
      return held?.conversation === conversationId
        ? held
        : { conversation: conversationId, key: lastKey }
    })
  }

  function toBottom() {
    const node = box.current
    at.current = { ...at.current, conversation: conversationId, bottom: true }
    if (node) node.scrollTop = node.scrollHeight
    setAway(null)
  }

  React.useLayoutEffect(() => {
    const node = box.current
    if (!node) return
    // Sending your own message always brings you back down, once.
    let sent = false
    for (const row of rows) {
      if (!row.pending || sentKeys.current.has(row.key)) continue
      sentKeys.current.add(row.key)
      sent = true
    }
    if (sent || at.current.conversation !== conversationId || at.current.bottom) {
      at.current = { ...at.current, conversation: conversationId, bottom: true }
      node.scrollTop = node.scrollHeight
      return
    }
    const anchor = node.querySelector<HTMLElement>(`[data-key="${CSS.escape(at.current.key)}"]`)
    if (!anchor) return
    const offset = anchor.getBoundingClientRect().top - node.getBoundingClientRect().top
    node.scrollTop += offset - at.current.offset
  })

  // True only while the newest message is really on screen: not in a hidden
  // pane, not scrolled away, not below the fold of the page.
  React.useEffect(() => {
    const node = end.current
    if (!node) return
    const observer = new IntersectionObserver((entries) =>
      setOnScreen(entries[entries.length - 1].isIntersecting)
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [conversationId])

  const since = away?.conversation === conversationId ? away.key : null
  const from = since === null ? -1 : delivered.findIndex((r) => r.key === since)
  const unseen = from < 0 ? [] : delivered.slice(from + 1)

  return { box, end, onScreen, onScroll: remember, toBottom, unseen }
}
