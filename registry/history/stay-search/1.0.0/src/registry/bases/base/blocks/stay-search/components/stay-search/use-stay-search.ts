"use client"

import * as React from "react"

import { cleanQuery, queryKey } from "./query"
import type {
  Stay,
  StayQuery,
  StaySaveResult,
  StaySearchRequest,
  StaySearchResult,
} from "./types"

export type UseStaySearchOptions = {
  search: (request: StaySearchRequest) => Promise<StaySearchResult>
  /** Pass it, with `onChange`, to keep the query in the address or your own state. */
  value?: Partial<StayQuery>
  defaultValue?: Partial<StayQuery>
  onChange?: (query: StayQuery) => void
  /** Ids of the places already saved. */
  saved?: string[]
  onSave?: (id: string, saved: boolean) => Promise<StaySaveResult>
}

type Results = {
  /** The query and attempt these results answer. */
  for: string
  status: "loading" | "ready" | "error"
  stays: Stay[]
  total: number
  cursor: string | null
  error?: string
  more: "idle" | "loading" | "error"
  moreError?: string
  /** Where the latest further page starts in `stays`. */
  added: number | null
}

const loading = (wanted: string): Results => ({
  for: wanted,
  status: "loading",
  stays: [],
  total: 0,
  cursor: null,
  more: "idle",
  added: null,
})

const unique = (stays: Stay[]) => [...new Map(stays.map((stay) => [stay.id, stay])).values()]

/**
 * The query on screen. A change shows at once; the app's value wins when it
 * differs, except when it is only an earlier change of ours arriving late.
 */
function useQuery({ value, defaultValue, onChange }: UseStaySearchOptions) {
  const theirs = value === undefined ? undefined : queryKey(value)
  const [state, setState] = React.useState(() => ({
    seen: theirs,
    key: theirs ?? queryKey(defaultValue),
    sent: [] as string[],
  }))
  if (theirs !== state.seen) {
    const at = theirs === undefined ? -1 : state.sent.indexOf(theirs)
    const late = at >= 0 && at < state.sent.length - 1
    setState({
      seen: theirs,
      key: late || theirs === undefined ? state.key : theirs,
      sent: late ? state.sent.slice(at + 1) : [],
    })
  }
  const query = React.useMemo(() => JSON.parse(state.key) as StayQuery, [state.key])

  function change(patch: Partial<StayQuery>) {
    const next = cleanQuery({ ...query, ...patch })
    const key = JSON.stringify(next)
    if (key === state.key) return false
    setState((now) => ({
      ...now,
      key,
      sent: value === undefined ? [] : [...now.sent, key].slice(-20),
    }))
    onChange?.(next)
    return true
  }

  return { query, key: state.key, change }
}

/** Saved places. A tap shows at once and goes back if the server refuses it. */
function useSaved({ saved = [], onSave }: UseStaySearchOptions) {
  type Held = { value: boolean; seen: boolean; busy: boolean }
  const [held, setHeld] = React.useState<Record<string, Held>>({})
  const [problem, setProblem] = React.useState<{ id: string; want: boolean; message?: string } | null>(null)
  const sending = React.useRef(new Set<string>())
  const theirs = React.useRef(saved)
  React.useLayoutEffect(() => {
    theirs.current = saved
  })

  // An answer the app has since moved past is forgotten, so it cannot come back.
  const stale = Object.keys(held).filter(
    (id) => !held[id].busy && held[id].seen !== saved.includes(id)
  )
  if (stale.length) {
    setHeld((now) => {
      const next = { ...now }
      for (const id of stale) delete next[id]
      return next
    })
  }

  const isSaved = (id: string) => (id in held ? held[id].value : saved.includes(id))

  async function toggle(id: string) {
    if (!onSave || sending.current.has(id)) return
    sending.current.add(id)
    const value = !isSaved(id)
    setProblem(null)
    setHeld((now) => ({ ...now, [id]: { value, seen: saved.includes(id), busy: true } }))
    let result: StaySaveResult
    try {
      result = await onSave(id, value)
    } catch {
      result = { ok: false }
    }
    sending.current.delete(id)
    setHeld((now) => {
      const next = { ...now }
      if (result.ok) next[id] = { value, seen: theirs.current.includes(id), busy: false }
      else delete next[id]
      return next
    })
    if (!result.ok) setProblem({ id, want: value, message: result.error })
  }

  // Nothing to report once the list says what was asked for after all.
  const saveProblem = problem && isSaved(problem.id) !== problem.want ? problem : null

  return { isSaved, toggle, saveProblem }
}

export function useStaySearch(options: UseStaySearchOptions) {
  const { query, key, change } = useQuery(options)
  const [attempt, setAttempt] = React.useState(0)
  const wanted = `${attempt}:${key}`
  const [results, setResults] = React.useState<Results>(() => loading(wanted))
  if (results.for !== wanted) setResults(loading(wanted))

  const search = React.useRef(options.search)
  React.useLayoutEffect(() => {
    search.current = options.search
  })
  // Every new search moves this on: whatever still carries an older number is dropped.
  const turn = React.useRef(0)
  const paging = React.useRef(0)

  React.useEffect(() => {
    const mine = ++turn.current
    void (async () => {
      let answer: StaySearchResult
      try {
        answer = await search.current(JSON.parse(key) as StayQuery)
      } catch {
        answer = { ok: false }
      }
      if (mine !== turn.current) return
      setResults(
        answer.ok
          ? {
              ...loading(wanted),
              status: "ready",
              stays: unique(answer.stays),
              total: answer.total,
              cursor: answer.nextCursor ?? null,
            }
          : { ...loading(wanted), status: "error", error: answer.error }
      )
    })()
  }, [key, wanted])

  async function loadMore() {
    const mine = turn.current
    if (paging.current === mine || results.status !== "ready" || !results.cursor) return
    paging.current = mine
    const { cursor } = results
    setResults((now) => ({ ...now, more: "loading", moreError: undefined, added: null }))
    let answer: StaySearchResult
    try {
      answer = await search.current({ ...query, cursor })
    } catch {
      answer = { ok: false }
    }
    if (mine !== turn.current) return
    paging.current = 0
    setResults((now) => {
      if (!answer.ok) return { ...now, more: "error", moreError: answer.error }
      const stays = unique([...now.stays, ...answer.stays])
      return {
        ...now,
        more: "idle",
        stays,
        total: answer.total,
        cursor: answer.nextCursor ?? null,
        added: now.stays.length,
      }
    })
  }

  return {
    query,
    change,
    results,
    loadMore,
    retry: () => setAttempt((n) => n + 1),
    ...useSaved(options),
  }
}
