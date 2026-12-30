"use client"

import * as React from "react"

import { newKey } from "./text"
import type { Answer, Created } from "./types"

/**
 * The app's bookmarks or highlights, with accepted changes shown until the
 * app's own list catches up. One write per record at a time.
 */
export function useRecords<T extends { id: string }>(given: T[]) {
  const [added, setAdded] = React.useState<T[]>([])
  const [removed, setRemoved] = React.useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = React.useState<ReadonlySet<string>>(new Set())
  const running = React.useRef(new Set<string>())
  /** Kept across a failure, so trying the same thing again sends the same key. */
  const keys = React.useRef(new Map<string, string>())

  const caught = added.filter((a) => given.some((g) => g.id === a.id))
  if (caught.length) setAdded(added.filter((a) => !caught.includes(a)))
  // Once the app has dropped it, the id is free to come back.
  const gone = [...removed].filter((id) => !given.some((g) => g.id === id))
  if (gone.length) setRemoved(new Set([...removed].filter((id) => !gone.includes(id))))
  const list = [...given, ...added.filter((a) => !caught.includes(a))].filter((r) => !removed.has(r.id))

  async function once<R extends Answer | Created>(flag: string, call: () => Promise<R>): Promise<R | Answer | null> {
    if (running.current.has(flag)) return null
    running.current.add(flag)
    setBusy(new Set(running.current))
    let result: R | Answer
    try {
      result = await call()
    } catch {
      result = { ok: false }
    }
    running.current.delete(flag)
    setBusy(new Set(running.current))
    return result
  }

  return {
    list,
    busy,
    async add(what: string, record: Omit<T, "id">, call: (key: string) => Promise<Created>) {
      let key = keys.current.get(what)
      if (!key) keys.current.set(what, (key = newKey()))
      const result = await once(what, () => call(key))
      if (result?.ok && "id" in result) {
        keys.current.delete(what)
        setAdded((all) => [...all, { ...record, id: result.id } as T])
        setRemoved((all) => new Set([...all].filter((id) => id !== result.id)))
      }
      return result
    },
    async remove(id: string, call: () => Promise<Answer>) {
      const result = await once(id, call)
      if (result?.ok) {
        setAdded((all) => all.filter((a) => a.id !== id))
        if (given.some((g) => g.id === id)) setRemoved((all) => new Set(all).add(id))
      }
      return result
    },
  }
}
