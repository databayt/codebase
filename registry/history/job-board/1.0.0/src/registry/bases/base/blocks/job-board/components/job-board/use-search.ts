"use client"

import * as React from "react"

import { EMPTY_QUERY, isEmptyQuery, unique } from "./logic"
import type { Page, Query, SearchResult } from "./types"

export type SearchFn = (query: Query & { cursor?: string }) => Promise<SearchResult>

type Found = {
  /** The question the list answers. */
  query: Query
  /** Null while the list is the one the app passed in. */
  first: Page | null
  more: Page | null
  /** Which of the app's pages `more` continues. */
  from: string
}

export function useSearch(initial: Page, onSearch: SearchFn) {
  const [found, setFound] = React.useState<Found>({ query: EMPTY_QUERY, first: null, more: null, from: "" })
  const [loading, setLoading] = React.useState<"search" | "more" | null>(null)
  const [failed, setFailed] = React.useState<{ kind: "search" | "more"; query: Query; error?: string } | null>(null)
  const call = React.useRef(0)
  const busy = React.useRef<"search" | "more" | null>(null)

  const base = JSON.stringify([initial.openings.map((o) => o.id), initial.next])
  const first = found.first ?? initial
  // Pages fetched after the app's list are dropped when that list changes.
  const more = found.first || found.from === base ? found.more : null
  const openings = unique([...first.openings, ...(more?.openings ?? [])])
  const next = more ? more.next : first.next

  async function ask(query: Query, cursor?: string) {
    try {
      return await onSearch(cursor ? { ...query, cursor } : query)
    } catch {
      return { ok: false as const, error: undefined }
    }
  }

  async function search(query: Query) {
    // Only the newest question is answered.
    const mine = ++call.current
    setFailed(null)
    if (isEmptyQuery(query)) {
      busy.current = null
      setLoading(null)
      return setFound({ query, first: null, more: null, from: base })
    }
    busy.current = "search"
    setLoading("search")
    const result = await ask(query)
    if (mine !== call.current) return
    busy.current = null
    setLoading(null)
    if (result.ok) setFound({ query, first: { openings: result.openings, next: result.next }, more: null, from: base })
    else setFailed({ kind: "search", query, error: result.error })
  }

  async function showMore() {
    if (busy.current || !next) return
    const mine = ++call.current
    busy.current = "more"
    setLoading("more")
    setFailed(null)
    const result = await ask(found.query, next)
    if (mine !== call.current) return
    busy.current = null
    setLoading(null)
    if (!result.ok) return setFailed({ kind: "more", query: found.query, error: result.error })
    const held = more?.openings ?? []
    setFound((now) => ({ ...now, from: base, more: { openings: [...held, ...result.openings], next: result.next } }))
  }

  return { openings, next, loading, failed, search, showMore, retry: () => (failed?.kind === "search" ? search(failed.query) : showMore()) }
}
