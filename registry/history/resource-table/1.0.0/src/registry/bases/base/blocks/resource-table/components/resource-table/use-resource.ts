"use client"

import * as React from "react"

import { toQuery } from "./query"
import type { ResourceLoadResult, ResourceQuery } from "./types"

export type ResourceOptions<Row> = {
  load: (
    query: ResourceQuery,
    options: { signal: AbortSignal }
  ) => Promise<ResourceLoadResult<Row>>
  paging: "page" | "cursor"
  query?: Partial<ResourceQuery>
  defaultQuery?: Partial<ResourceQuery>
  onQueryChange?: (query: ResourceQuery) => void
  pageSize: number
  refreshKey?: string | number
  searchDelay: number
}

type Answer<Row> = {
  key: string
  rows: Row[]
  total?: number
  nextCursor: string | null
  failed: boolean
  error?: string
}

// Back to the page before, or to the start when its cursor was never seen.
function previousPage(cursors: (string | null)[], page: number) {
  const known = cursors[page - 2]
  return known === undefined ? { page: 1, cursor: null } : { page: page - 1, cursor: known }
}

/**
 * Holds the query and loads its page. An answer to any older query is dropped.
 * The `query` prop wins whenever it changes to something not asked for here; a
 * late echo of an earlier change is ignored, so typing is never undone.
 */
export function useResource<Row>(options: ResourceOptions<Row>) {
  const { paging, pageSize, refreshKey, searchDelay } = options
  const given = options.query && toQuery(options.query, pageSize)
  const givenKey = given ? JSON.stringify(given) : ""
  const [state, setState] = React.useState(() => {
    const query = given ?? toQuery(options.defaultQuery, pageSize)
    return { query, text: query.search, seen: givenKey, pending: [] as string[], reload: 0 }
  })
  if (state.seen !== givenKey) {
    const echo = state.pending.indexOf(givenKey)
    setState(
      !given || echo >= 0
        ? { ...state, seen: givenKey, pending: state.pending.slice(echo + 1) }
        : { ...state, seen: givenKey, pending: [], query: given, text: given.search }
    )
  }
  const { query, text } = state

  const latest = React.useRef(options)
  React.useEffect(() => {
    latest.current = options
  })
  // The cursor each page was opened with, per search, filter, sort and size.
  const trail = React.useRef({ key: "", cursors: [null] as (string | null)[] })
  const steppedAfterWrite = React.useRef(false)

  const commit = React.useCallback(
    (from: ResourceQuery, patch: Partial<ResourceQuery>) => {
      const next = toQuery({ ...from, page: 1, cursor: null, ...patch }, from.pageSize)
      const key = JSON.stringify(next)
      if (key === JSON.stringify(from)) return
      setState((now) => ({ ...now, query: next, pending: [...now.pending.slice(-20), key] }))
      latest.current.onQueryChange?.(next)
    },
    []
  )

  React.useEffect(() => {
    if (text.trim() === query.search) return
    const timer = setTimeout(() => commit(query, { search: text }), searchDelay)
    return () => clearTimeout(timer)
  }, [text, query, searchDelay, commit])

  const wanted = JSON.stringify([query, state.reload, refreshKey ?? null])
  const [answer, setAnswer] = React.useState<Answer<Row> | null>(null)

  React.useEffect(() => {
    const asked = JSON.parse(wanted)[0] as ResourceQuery
    const listKey = JSON.stringify([asked.search, asked.filters, asked.sort, asked.pageSize])
    if (trail.current.key !== listKey) trail.current = { key: listKey, cursors: [null] }
    trail.current.cursors[asked.page - 1] = asked.cursor
    const abort = new AbortController()
    void (async () => {
      let result: ResourceLoadResult<Row>
      try {
        result = await latest.current.load(asked, { signal: abort.signal })
      } catch {
        result = { ok: false }
      }
      if (abort.signal.aborted) return
      if (!result.ok) {
        setAnswer({ key: wanted, rows: [], nextCursor: null, failed: true, error: result.error })
        return
      }
      // Past the end: the rows were removed, or the address was stale.
      if (!result.rows.length && asked.page > 1) {
        const last =
          result.total === undefined ? undefined : Math.max(1, Math.ceil(result.total / asked.pageSize))
        const near = steppedAfterWrite.current ? asked.page - 1 : 1
        steppedAfterWrite.current = false
        commit(
          asked,
          latest.current.paging === "cursor"
            ? previousPage(trail.current.cursors, asked.page)
            : { page: last !== undefined && last < asked.page ? last : near }
        )
        return
      }
      steppedAfterWrite.current = false
      setAnswer({
        key: wanted,
        rows: result.rows,
        total: result.total,
        nextCursor: result.nextCursor ?? null,
        failed: false,
      })
    })()
    return () => abort.abort()
  }, [wanted, commit])

  const loading = answer?.key !== wanted
  const total = answer?.total
  return {
    query,
    text,
    answer,
    loading,
    hasNext:
      !loading &&
      !!answer &&
      (paging === "cursor"
        ? answer.nextCursor !== null
        : total === undefined
          ? answer.rows.length === query.pageSize
          : query.page * query.pageSize < total),
    type: (value: string) => setState((now) => ({ ...now, text: value })),
    change: (patch: Partial<ResourceQuery>) => commit(query, { search: text, ...patch }),
    next: () =>
      commit(query, {
        page: query.page + 1,
        cursor: paging === "cursor" ? (answer?.nextCursor ?? null) : null,
      }),
    previous: () =>
      commit(
        query,
        paging === "cursor"
          ? previousPage(trail.current.cursors, query.page)
          : { page: query.page - 1 }
      ),
    clear: () => {
      setState((now) => ({ ...now, text: "" }))
      commit(query, { search: "", filters: {} })
    },
    reload: (afterWrite = false) => {
      steppedAfterWrite.current = afterWrite
      setState((now) => ({ ...now, reload: now.reload + 1 }))
    },
  }
}

export type Resource<Row> = ReturnType<typeof useResource<Row>>
