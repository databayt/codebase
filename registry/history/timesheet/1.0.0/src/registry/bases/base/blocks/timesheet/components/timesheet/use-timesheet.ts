"use client"

import * as React from "react"

import { formatTime, parseTime } from "./time"
import type { Refusal, SaveRequest, Sheet, SheetResult, SubmitRequest, TimesheetEntry } from "./types"

/** What was typed over one cell. */
type Edit = { text?: string; note?: string }

type Call = { kind: "save"; request: SaveRequest } | { kind: "submit"; request: SubmitRequest }

export type Message =
  | { type: "saved" | "submitted" | "nothingToSave" | "nothingToSubmit" | "saveFirst" }
  /** `cells` were edited here and have since changed where they are saved. */
  | { type: "changed"; cells: string[] }
  | { type: "failed"; error?: string }

export type Week = {
  base: Sheet
  edits: Record<string, Edit>
  /** Every value sent for a cell, so our own echo is not taken for someone else's change. */
  sent: string[]
  added: string[]
  /** Sent and not accepted: the same request goes again if nothing changed. */
  unanswered: Call | null
  /** No answer came at all, so it may be recorded. */
  unsure: boolean
  /** Saves that got no answer, to know our own words when they come back. */
  lost: TimesheetEntry[][]
  busy: Call["kind"] | null
  message: Message | null
}

export const cellKey = (taskId: string, day: string) => `${taskId}|${day}`

// randomUUID is missing on plain http.
export const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

const fresh = (base: Sheet): Week => ({
  base, edits: {}, sent: [], added: [], unanswered: null, unsure: false, lost: [], busy: null, message: null,
})

const sig = (minutes: number, note: string) => `${minutes}:${note}`

export function baseCell(week: Week, key: string) {
  const found = week.base.entries.find((e) => cellKey(e.taskId, e.day) === key)
  return { minutes: found?.minutes ?? 0, note: found?.note ?? "" }
}

/** The cell as it would be saved. `minutes` is null while the text cannot be read. */
export function cell(week: Week, key: string) {
  const base = baseCell(week, key)
  const edit = week.edits[key]
  return {
    text: edit?.text,
    minutes: edit?.text === undefined ? base.minutes : parseTime(edit.text),
    note: edit?.note ?? base.note,
  }
}

export function changed(week: Week, key: string) {
  const mine = cell(week, key)
  const base = baseCell(week, key)
  return mine.minutes !== base.minutes || mine.note !== base.note
}

export const unsaved = (week: Week) => Object.keys(week.edits).some((key) => changed(week, key))

export const locked = (week: Week) => week.base.status === "submitted" || week.base.status === "approved"

/** A newer sheet replaces the base. Typing stays on top of it, and is reported where the two now differ. */
function absorb(week: Week | undefined, sheet: Sheet): Week {
  if (!week) return fresh(sheet)
  if (sheet.version <= week.base.version) return week
  const next = { ...week, base: sheet }
  const shut = locked(next)
  const edits: Week["edits"] = {}
  const cells: string[] = []
  for (const [key, edit] of Object.entries(week.edits)) {
    if (!changed(next, key)) continue
    // A locked week shows only what is recorded. What was typed over it is reported.
    if (shut) {
      cells.push(key)
      continue
    }
    edits[key] = edit
    const before = baseCell(week, key)
    const after = baseCell(next, key)
    const now = sig(after.minutes, after.note)
    if (now !== sig(before.minutes, before.note) && !week.sent.includes(`${key}=${now}`)) cells.push(key)
  }
  // A call whose answer was lost, now seen to be recorded, has nothing left to send.
  const call = week.unanswered
  const done =
    !week.busy && (call?.kind === "save" ? same(sheet.entries, call.request.entries) : sheet.status === "submitted")
  const unanswered = done ? null : call
  return { ...next, edits, unanswered, message: cells.length ? { type: "changed", cells } : null }
}

function entriesOf(week: Week, days: string[]): TimesheetEntry[] {
  const keys = new Set(week.base.entries.map((e) => cellKey(e.taskId, e.day)))
  Object.keys(week.edits).forEach((key) => keys.add(key))
  return [...keys].sort().flatMap((key) => {
    const at = key.lastIndexOf("|")
    const [taskId, day] = [key.slice(0, at), key.slice(at + 1)]
    const { minutes, note } = cell(week, key)
    if (!days.includes(day) || minutes === null || (!minutes && !note)) return []
    return [{ taskId, day, minutes, ...(note && { note }) }]
  })
}

const same = (a: TimesheetEntry[], b: TimesheetEntry[]) => {
  const flat = (list: TimesheetEntry[]) =>
    JSON.stringify(list.map((e) => sig(e.minutes, e.note ?? "") + cellKey(e.taskId, e.day)).sort())
  return flat(a) === flat(b)
}

export type TimesheetActions = {
  onSave: (request: SaveRequest) => Promise<SheetResult>
  onSubmit: (request: SubmitRequest) => Promise<SheetResult>
}

export function useTimesheet(sheet: Sheet, days: string[], lang: string, actions: TimesheetActions) {
  const [weeks, setWeeks] = React.useState<Record<string, Week>>(() => ({ [sheet.weekStart]: fresh(sheet) }))
  const held = weeks[sheet.weekStart]
  if (!held || sheet.version > held.base.version) {
    setWeeks((all) => ({ ...all, [sheet.weekStart]: absorb(all[sheet.weekStart], sheet) }))
  }
  const week = held ? absorb(held, sheet) : fresh(sheet)
  const id = sheet.weekStart

  // Every change names its week, so a late answer cannot land on another one.
  const update = React.useCallback((at: string, change: (week: Week) => Week) => {
    setWeeks((all) => (all[at] ? { ...all, [at]: change(all[at]) } : all))
  }, [])

  const running = React.useRef(new Set<string>())
  const latest = React.useRef({ actions, weeks })
  React.useLayoutEffect(() => {
    latest.current = { actions, weeks }
  })

  async function send(at: string, call: Call) {
    if (running.current.has(at)) return
    running.current.add(at)
    const lost = latest.current.weeks[at]?.lost ?? []
    const values = new Map<string, TimesheetEntry>(call.kind === "save" ? call.request.entries.map((e) => [cellKey(e.taskId, e.day), e]) : [])
    const started = call
    update(at, (now) => {
      // A cell emptied on purpose is sent too, by being left out.
      const keys = started.kind === "save" ? new Set([...values.keys(), ...Object.keys(now.edits)]) : new Set<string>()
      const sent = [...keys].map((key) => `${key}=${sig(values.get(key)?.minutes ?? 0, values.get(key)?.note ?? "")}`)
      return { ...now, sent: [...now.sent, ...sent], busy: started.kind, unanswered: started, message: null }
    })

    let result: SheetResult | Refusal
    let unsure = false
    for (let tries = 0; ; tries++) {
      try {
        const { onSave, onSubmit } = latest.current.actions
        result = call.kind === "save" ? await onSave(call.request) : await onSubmit(call.request)
      } catch {
        result = { ok: false }
        unsure = true
      }
      if (result.ok || !result.conflict || call.kind !== "save" || tries > 1) break
      // In the way is our own earlier save, whose answer was lost: go on from there.
      const { entries, version } = result.sheet
      if (same(entries, call.request.entries) || !lost.some((old) => same(old, entries))) break
      call = { kind: "save", request: { ...call.request, version, idempotencyKey: newKey() } }
    }
    const last = call
    running.current.delete(at)

    update(at, (now) => {
      const done = { ...now, busy: null }
      if (result.ok) {
        const next = absorb(done, result.sheet) // a clash that arrived during the call stays
        const said: Message = { type: result.sheet.status === "submitted" ? "submitted" : "saved" }
        return { ...next, unanswered: null, unsure: false, lost: [], sent: [], message: next.message?.type === "changed" ? next.message : said }
      }
      if (result.conflict) {
        const next = { ...absorb(done, result.sheet), unanswered: null, unsure: false }
        // The "conflict" is our own save whose answer was lost.
        if (last.kind === "save" && same(result.sheet.entries, last.request.entries)) {
          return { ...next, message: { type: "saved" } }
        }
        return { ...next, message: next.message ?? { type: "changed", cells: [] } }
      }
      return {
        ...done,
        unanswered: last,
        unsure,
        lost: unsure && last.kind === "save" ? [...now.lost, last.request.entries] : now.lost,
        message: { type: "failed", error: result.error },
      }
    })
  }

  function save() {
    if (week.busy || locked(week)) return
    const old = week.unanswered
    const entries = entriesOf(week, days)
    if (old?.kind === "save" && same(old.request.entries, entries)) return void send(id, old)
    if (!old && !unsaved(week)) return update(id, (now) => ({ ...now, message: { type: "nothingToSave" } }))
    void send(id, { kind: "save", request: { weekStart: id, version: week.base.version, entries, idempotencyKey: newKey() } })
  }

  /** True when submitting may be confirmed; otherwise says why not. */
  function canSubmit() {
    if (week.busy || locked(week)) return false
    const problem = unsaved(week) ? "saveFirst" : !week.base.entries.some((e) => e.minutes) ? "nothingToSubmit" : null
    if (problem) update(id, (now) => ({ ...now, message: { type: problem } }))
    return !problem
  }

  function submit() {
    if (!canSubmit()) return
    const old = week.unanswered
    if (old?.kind === "submit" && old.request.version === week.base.version) return void send(id, old)
    void send(id, { kind: "submit", request: { weekStart: id, version: week.base.version, idempotencyKey: newKey() } })
  }

  function edit(key: string, change: { text?: string; note?: string } | null) {
    update(id, (now) => {
      if (locked(now)) return now
      const edits = { ...now.edits, [key]: { ...now.edits[key], ...change } }
      const next = { ...now, edits, message: now.message?.type === "changed" ? now.message : null }
      if (change) return next
      // Leaving the cell: back to what is saved (unless a call may still change that), or tidied.
      const { text } = edits[key]
      const minutes = text === undefined ? null : parseTime(text)
      if (!changed(next, key) && !now.busy && !now.unanswered) delete edits[key]
      else if (minutes !== null) {
        edits[key] = { ...edits[key], text: minutes ? formatTime(minutes, lang) : "" }
      }
      return next
    })
  }

  // A save without an answer goes again on the way out. One that was refused does not.
  const flush = React.useRef(() => {})
  React.useLayoutEffect(() => {
    flush.current = () => {
      for (const [at, now] of Object.entries(latest.current.weeks)) {
        if (now.unanswered?.kind === "save" && now.unsure && !now.busy && !running.current.has(at)) void send(at, now.unanswered)
      }
    }
  })
  const dirty = Object.values({ ...weeks, [id]: week }).some((w) => unsaved(w) || w.busy || w.unanswered)
  const mounted = React.useRef(false)
  React.useEffect(() => {
    mounted.current = true
    const leave = () => flush.current()
    const hide = () => document.visibilityState === "hidden" && flush.current()
    window.addEventListener("pagehide", leave)
    document.addEventListener("visibilitychange", hide)
    return () => {
      window.removeEventListener("pagehide", leave)
      document.removeEventListener("visibilitychange", hide)
      mounted.current = false
      // Strict mode mounts again at once; only a real exit is still gone a moment later.
      queueMicrotask(() => {
        if (!mounted.current) flush.current()
      })
    }
  }, [])
  React.useEffect(() => {
    if (!dirty) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [dirty])

  return {
    week,
    /** Other weeks whose last call failed. */
    failedElsewhere: Object.entries(weeks).flatMap(([at, w]) => (at !== id && w.unanswered && !w.busy ? [at] : [])),
    save,
    canSubmit,
    submit,
    edit,
    /** Takes a sheet from any other answer. */
    adopt: (next: Sheet) => setWeeks((all) => ({ ...all, [next.weekStart]: absorb(all[next.weekStart], next) })),
    addRows: (ids: string[]) => update(id, (now) => ({ ...now, added: [...new Set([...now.added, ...ids])] })),
  }
}
