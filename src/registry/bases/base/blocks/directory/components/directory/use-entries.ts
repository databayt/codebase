"use client"

import * as React from "react"

import { same } from "./logic"
import type { DirectoryEntry } from "./types"

/** A record the server accepted, and what the app's list said for it then. */
type Held = { entry: DirectoryEntry; seen: string }

/**
 * The app's list, with accepted saves and removals shown until the list itself
 * catches up. As soon as the app's record changes, it wins for good.
 */
export function useEntries(entries: DirectoryEntry[]) {
  const [held, setHeld] = React.useState<ReadonlyMap<string, Held>>(new Map())
  const [removed, setRemoved] = React.useState<ReadonlySet<string>>(new Set())
  const byId = new Map(entries.map((entry) => [entry.id, entry]))
  const seenOf = (id: string) => (byId.has(id) ? JSON.stringify(byId.get(id)) : "")

  const stale = [...held].filter(([id, h]) => h.seen !== seenOf(id))
  if (stale.length) {
    const next = new Map(held)
    for (const [id] of stale) next.delete(id)
    setHeld(next)
  }
  // Once the list has dropped it, the id is free to come back.
  const gone = [...removed].filter((id) => !byId.has(id))
  if (gone.length) setRemoved(new Set([...removed].filter((id) => byId.has(id))))

  const list = [
    ...entries.map((entry) => held.get(entry.id)?.entry ?? entry),
    ...[...held.values()].filter((h) => !byId.has(h.entry.id)).map((h) => h.entry),
  ].filter((entry) => !removed.has(entry.id))

  return {
    list,
    keep(entry: DirectoryEntry) {
      const current = byId.get(entry.id)
      if (current && same(current, entry)) return
      setHeld((now) => new Map(now).set(entry.id, { entry, seen: seenOf(entry.id) }))
    },
    drop(id: string) {
      setHeld((now) => {
        const next = new Map(now)
        next.delete(id)
        return next
      })
      if (byId.has(id)) setRemoved((now) => new Set(now).add(id))
    },
  }
}
