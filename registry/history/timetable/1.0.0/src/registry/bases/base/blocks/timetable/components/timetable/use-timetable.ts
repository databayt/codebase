"use client"

import * as React from "react"

import {
  contentOf,
  type ChangeResult,
  type LessonDraft,
  type PlaceRequest,
  type PlaceResult,
  type RemoveRequest,
  type TimetableLesson,
  type TimetableRefusal,
  type UpdateRequest,
} from "./logic"

export type TimetableActions = {
  onPlace?: (request: PlaceRequest) => Promise<PlaceResult>
  onUpdate?: (request: UpdateRequest) => Promise<ChangeResult>
  onRemove?: (request: RemoveRequest) => Promise<ChangeResult>
}

export type Change =
  | { type: "place"; draft: LessonDraft }
  | { type: "update"; lesson: TimetableLesson; was: TimetableLesson }
  | { type: "remove"; lesson: TimetableLesson }

export type Outcome = { ok: true; id: string } | TimetableRefusal

/** What this block changed, and the older copies the app may still pass back. */
type Local = { value: TimetableLesson | null; stale: string[] }

// randomUUID is missing on plain http.
const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

// Where it started belongs to it: the same place reached from elsewhere is another change.
const signature = (change: Change) =>
  change.type === "place"
    ? `place ${contentOf(change.draft)}`
    : change.type === "update"
      ? `update ${change.lesson.id} ${contentOf(change.was)} ${contentOf(change.lesson)}`
      : `remove ${change.lesson.id}`

export function useTimetable(lessons: TimetableLesson[], actions: TimetableActions) {
  const [local, setLocal] = React.useState<Record<string, Local>>({})
  const [busy, setBusy] = React.useState<string[]>([])
  const running = React.useRef(new Set<string>())
  const keys = React.useRef(new Map<string, string>())
  const count = React.useRef(0)

  const theirs = new Map(lessons.map((l) => [l.id, l]))
  const text = (id: string) => JSON.stringify(theirs.get(id) ?? null)

  // App data that is neither what was set here nor an older copy of it wins for good.
  const foreign = Object.keys(local).filter((id) => {
    const mine = local[id]
    return !busy.includes(id) && text(id) !== JSON.stringify(mine.value) && !mine.stale.includes(text(id))
  })
  if (foreign.length) {
    setLocal((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !foreign.includes(id))))
  }

  const shown = lessons.filter((l) => !local[l.id] || foreign.includes(l.id))
  const inApp = new Set(lessons.map(contentOf))
  for (const [id, mine] of Object.entries(local)) {
    if (foreign.includes(id) || !mine.value) continue
    // A new lesson the app already shows under its own id is not drawn twice.
    if (busy.includes(id) && id.startsWith("new:") && inApp.has(contentOf(mine.value))) continue
    shown.push(mine.value)
  }

  /** One change per lesson at a time. The same change sent again keeps its key. */
  async function run(change: Change): Promise<Outcome | null> {
    const what = signature(change)
    const id = change.type === "place" ? `new:${++count.current}` : change.lesson.id
    const lock = change.type === "place" ? what : id
    if (running.current.has(lock)) return null
    running.current.add(lock)
    const idempotencyKey = keys.current.get(what) ?? newKey()
    keys.current.set(what, idempotencyKey)

    const value =
      change.type === "remove" ? null : change.type === "update" ? change.lesson : { ...change.draft, id }
    const before = local[id]
    const older = [...(before?.stale ?? []), text(id), JSON.stringify(before?.value ?? theirs.get(id) ?? null)]
    const stale = [...new Set(older)].filter((copy) => copy !== JSON.stringify(value))
    setLocal((all) => ({ ...all, [id]: { value, stale } }))
    setBusy((all) => [...all, id])

    let result: PlaceResult | ChangeResult
    try {
      if (change.type === "place") result = await actions.onPlace!({ lesson: change.draft, idempotencyKey })
      else if (change.type === "update") {
        result = await actions.onUpdate!({ lesson: change.lesson, was: change.was, idempotencyKey })
      } else result = await actions.onRemove!({ lesson: change.lesson, idempotencyKey })
    } catch {
      result = { ok: false }
    }

    running.current.delete(lock)
    if (result.ok) keys.current.delete(what)
    const ok = result.ok
    const realId = "id" in result ? result.id : id
    setLocal((all) => {
      const next = { ...all }
      if (!ok) {
        if (before) next[id] = before
        else delete next[id]
      } else if (change.type === "place") {
        delete next[id]
        next[realId] = { value: { ...change.draft, id: realId }, stale: ["null"] }
      }
      return next
    })
    setBusy((all) => all.filter((other) => other !== id))
    return result.ok ? { ok: true, id: realId } : result
  }

  /** True when this very change was tried and not accepted. */
  const tried = (change: Change) => keys.current.has(signature(change))

  return { lessons: shown, busy, run, tried }
}
