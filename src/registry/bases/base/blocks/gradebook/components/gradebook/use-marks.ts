"use client"

import * as React from "react"

import type { Mark, MarkEntry } from "./average"
import { keyOf, sameMark } from "./marks"

export type MarkRequest = {
  personId: string
  assessmentId: string
  /** `null` clears the mark. The same request may safely be sent twice. */
  mark: Mark | null
}
export type MarkResult = { ok: true } | { ok: false; error?: string }

type Cell = {
  waiting?: MarkRequest
  sending?: MarkRequest
  /** Accepted by the server, and what the app's data said when it was sent. */
  held?: { mark: Mark | null; seen: string }
  state?: "saving" | "saved" | "failed"
  error?: string
}

/** Writes on the way at once, over the whole table. */
const AT_ONCE = 4

function shown(cell: Cell | undefined, theirs: Mark | null) {
  const pending = cell?.waiting ?? cell?.sending
  if (pending) return pending.mark
  return cell?.held && cell.held.seen === JSON.stringify(theirs) ? cell.held.mark : theirs
}

/**
 * A mark shows at once. Each cell has one write on the way at a time, and only
 * its newest value waits behind. A refused mark goes back.
 */
export function useMarks(marks: MarkEntry[], onSave: (request: MarkRequest) => Promise<MarkResult>) {
  const theirs = new Map(marks.map((m) => [keyOf(m.personId, m.assessmentId), m.mark]))
  const [cells, setCells] = React.useState<ReadonlyMap<string, Cell>>(new Map())

  const store = React.useRef(new Map<string, Cell>())
  const queue = React.useRef<string[]>([])
  const active = React.useRef(0)
  const latest = React.useRef({ theirs, onSave })
  React.useEffect(() => {
    latest.current = { theirs, onSave }
  })
  const publish = () => setCells(new Map([...store.current].map(([key, cell]) => [key, { ...cell }])))

  // Once the app's data has moved on, an accepted value is history. Kept, it
  // would come back if the app ever returned to the value it replaced.
  const seen = JSON.stringify(marks)
  React.useEffect(() => {
    let changed = false
    for (const [key, cell] of store.current) {
      if (!cell.held || cell.held.seen === JSON.stringify(latest.current.theirs.get(key) ?? null)) continue
      delete cell.held
      changed = true
    }
    if (changed) publish()
  }, [seen])

  React.useEffect(() => {
    const leave = (event: BeforeUnloadEvent) => {
      if ([...store.current.values()].some((cell) => cell.waiting || cell.sending)) event.preventDefault()
    }
    window.addEventListener("beforeunload", leave)
    return () => window.removeEventListener("beforeunload", leave)
  }, [])

  async function run(key: string) {
    const cell = store.current.get(key)!
    const job = cell.waiting!
    cell.sending = job
    cell.waiting = undefined
    const before = JSON.stringify(latest.current.theirs.get(key) ?? null)
    let result: MarkResult
    try {
      result = await latest.current.onSave(job)
    } catch {
      result = { ok: false }
    }
    cell.sending = undefined
    if (result.ok) {
      const now = JSON.stringify(latest.current.theirs.get(key) ?? null)
      cell.held = now === before ? { mark: job.mark, seen: now } : undefined
    }
    // Read again: a newer value may have been typed during the call.
    const newer = (cell as Cell).waiting
    cell.state = newer ? "saving" : result.ok ? "saved" : "failed"
    cell.error = result.ok || newer ? undefined : result.error
    if (newer) queue.current.push(key)
    active.current--
    publish()
    pump()
  }

  function pump() {
    while (active.current < AT_ONCE && queue.current.length) {
      active.current++
      void run(queue.current.shift()!)
    }
  }

  function write(requests: MarkRequest[]) {
    for (const request of requests) {
      const key = keyOf(request.personId, request.assessmentId)
      let cell = store.current.get(key)
      if (sameMark(request.mark, shown(cell, latest.current.theirs.get(key) ?? null))) continue
      if (!cell) store.current.set(key, (cell = {}))
      if (!cell.waiting && !cell.sending) queue.current.push(key)
      cell.waiting = request
      cell.state = "saving"
      cell.error = undefined
    }
    publish()
    pump()
  }

  function dismiss(key: string) {
    const cell = store.current.get(key)
    if (cell?.state !== "failed") return
    cell.state = undefined
    cell.error = undefined
    publish()
  }

  return {
    mark: (key: string) => shown(cells.get(key), theirs.get(key) ?? null),
    state: (key: string) => cells.get(key)?.state,
    error: (key: string) => cells.get(key)?.error,
    all: [...cells],
    write,
    dismiss,
  }
}
