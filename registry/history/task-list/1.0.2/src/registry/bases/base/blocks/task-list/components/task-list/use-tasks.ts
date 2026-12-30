"use client"

import * as React from "react"

import { FIELDS, newKey, type Task, type TaskFields } from "./tasks"

export type CreateRequest = TaskFields & {
  /** The same on every retry: a repeat must return the first task. */
  idempotencyKey: string
}
export type CreateResult = { ok: true; id: string } | { ok: false; error?: string }
export type UpdateRequest = { id: string; changes: Partial<TaskFields> }
export type UpdateResult = { ok: true } | { ok: false; error?: string }

type Job = { changes: Partial<TaskFields>; settle: (result: UpdateResult) => void }
/** A value the server accepted, and what the app's own data said when it was sent. */
type Held = { value: string; seen: string }
type Entry = { waiting: Job[]; held: Partial<Record<keyof TaskFields, Held>> }

export type Adding = { request: CreateRequest; failed: boolean; error?: string }

function withHeld(task: Task, entry?: Entry): Task {
  if (!entry) return task
  const next: Record<string, string> = { ...task }
  for (const field of FIELDS) {
    const held = entry.held[field]
    // The app's own data wins as soon as it changes.
    if (held && held.seen === task[field]) next[field] = held.value
  }
  return next as Task
}

/**
 * Changes are shown at once and sent one at a time per task, in order. A
 * refused one goes back. New tasks wait in `adding` until the server has them.
 */
export function useTasks(
  tasks: Task[],
  onUpdate: (request: UpdateRequest) => Promise<UpdateResult>,
  onCreate: (request: CreateRequest) => Promise<CreateResult>
) {
  const [entries, setEntries] = React.useState<ReadonlyMap<string, Entry>>(new Map())
  const [adding, setAdding] = React.useState<Adding[]>([])
  const seen = JSON.stringify(tasks)
  const [added, setAdded] = React.useState({ seen, tasks: [] as Task[] })
  if (added.seen !== seen) setAdded({ seen, tasks: [] })

  // The queues run outside render, so they keep their own up-to-date copies.
  const store = React.useRef(new Map<string, Entry>())
  const sending = React.useRef(new Set<string>())
  const latest = React.useRef({ tasks, added: added.tasks, onUpdate, onCreate })
  React.useEffect(() => {
    latest.current = { tasks, added: added.tasks, onUpdate, onCreate }
  })

  const find = (id: string) =>
    latest.current.tasks.find((t) => t.id === id) ?? latest.current.added.find((t) => t.id === id)

  // Once the app's data has moved on, an accepted value is history. Kept, it
  // would come back if the app ever returned to the value it replaced.
  React.useEffect(() => {
    let changed = false
    for (const task of tasks) {
      const entry = store.current.get(task.id)
      if (!entry) continue
      for (const field of FIELDS) {
        const held = entry.held[field]
        if (!held || held.seen === task[field]) continue
        const next = { ...entry.held }
        delete next[field]
        entry.held = next
        changed = true
      }
    }
    if (changed) setEntries(new Map(store.current))
  }, [tasks])

  async function run(id: string) {
    const entry = store.current.get(id)!
    while (entry.waiting.length) {
      const { changes, settle } = entry.waiting[0]
      const before = find(id)
      let result: UpdateResult
      try {
        result = before ? await latest.current.onUpdate({ id, changes }) : { ok: false }
      } catch {
        result = { ok: false }
      }
      entry.waiting = entry.waiting.slice(1)
      const now = find(id)
      if (result.ok && before && now) {
        const held = { ...entry.held }
        for (const field of FIELDS) {
          const value = changes[field]
          if (value === undefined) continue
          if (now[field] === before[field]) held[field] = { value, seen: now[field] }
          else delete held[field]
        }
        entry.held = held
      }
      setEntries(new Map(store.current))
      settle(result)
    }
    sending.current.delete(id)
  }

  function update(id: string, changes: Partial<TaskFields>) {
    return new Promise<UpdateResult>((settle) => {
      let entry = store.current.get(id)
      if (!entry) store.current.set(id, (entry = { waiting: [], held: {} }))
      entry.waiting = [...entry.waiting, { changes, settle }]
      setEntries(new Map(store.current))
      if (!sending.current.has(id)) {
        sending.current.add(id)
        void run(id)
      }
    })
  }

  const inFlight = React.useRef(new Set<string>())
  async function send(request: CreateRequest) {
    const key = request.idempotencyKey
    if (inFlight.current.has(key)) return false
    inFlight.current.add(key)
    setAdding((all) => [...all.filter((a) => a.request.idempotencyKey !== key), { request, failed: false }])
    let result: CreateResult
    try {
      result = await latest.current.onCreate(request)
    } catch {
      result = { ok: false }
    }
    inFlight.current.delete(key)
    if (!result.ok) {
      const { error } = result
      setAdding((all) => all.map((a) => (a.request.idempotencyKey === key ? { request, failed: true, error } : a)))
      return false
    }
    const fields: TaskFields & { idempotencyKey?: string } = { ...request }
    delete fields.idempotencyKey
    const { id } = result
    setAdding((all) => all.filter((a) => a.request.idempotencyKey !== key))
    // Unless the app's list already has it.
    if (!latest.current.tasks.some((t) => t.id === id)) {
      setAdded((now) => ({ ...now, tasks: [...now.tasks.filter((t) => t.id !== id), { ...fields, id }] }))
    }
    return true
  }

  const known = new Set(tasks.map((task) => task.id))
  const list = [...tasks, ...added.tasks.filter((task) => !known.has(task.id))].map((task) => {
    const entry = entries.get(task.id)
    let shown = withHeld(task, entry)
    for (const job of entry?.waiting ?? []) shown = { ...shown, ...job.changes }
    return shown
  })

  return {
    list,
    adding,
    saving: (id: string) => !!entries.get(id)?.waiting.length,
    update,
    add: (fields: TaskFields) => send({ ...fields, idempotencyKey: newKey() }),
    retry: send,
    discard: (key: string) => setAdding((all) => all.filter((a) => a.request.idempotencyKey !== key)),
  }
}
