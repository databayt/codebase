"use client"

import * as React from "react"

import type { NotificationActions, NotificationPreferences, PreferenceChange } from "./types"

const cell = (kind: string, channel: string) => JSON.stringify([kind, channel])

function set(prefs: NotificationPreferences, change: PreferenceChange): NotificationPreferences {
  return {
    ...prefs,
    values: {
      ...prefs.values,
      [change.kind]: { ...prefs.values[change.kind], [change.channel]: change.enabled },
    },
  }
}

/** One write at a time per switch. A refused change goes back. */
export function usePreferences({ loadPreferences, savePreference }: NotificationActions) {
  const [data, setData] = React.useState<NotificationPreferences>()
  const [error, setError] = React.useState<{ at: "load" | "save"; message?: string }>()
  const [saving, setSaving] = React.useState<string[]>([])
  const pending = React.useRef(new Map<string, PreferenceChange>())
  const latest = React.useRef(0)

  async function load() {
    const mine = ++latest.current
    setError(undefined)
    let result: Awaited<ReturnType<NonNullable<typeof loadPreferences>>>
    try {
      result = await loadPreferences!()
    } catch {
      result = { ok: false }
    }
    if (mine !== latest.current) return
    if (!result.ok) return setError({ at: "load", message: result.error })
    // A switch still being saved keeps the value the person chose.
    setData([...pending.current.values()].reduce(set, result.preferences))
  }

  async function toggle(change: PreferenceChange) {
    const key = cell(change.kind, change.channel)
    if (pending.current.has(key)) return
    pending.current.set(key, change)
    setSaving([...pending.current.keys()])
    setError(undefined)
    setData((old) => old && set(old, change))
    let result: { ok: boolean; error?: string }
    try {
      result = await savePreference!(change)
    } catch {
      result = { ok: false }
    }
    pending.current.delete(key)
    setSaving([...pending.current.keys()])
    if (result.ok) return
    setData((old) => old && set(old, { ...change, enabled: !change.enabled }))
    setError({ at: "save", message: result.error })
  }

  return {
    data,
    error,
    isSaving: (kind: string, channel: string) => saving.includes(cell(kind, channel)),
    load,
    toggle,
  }
}

export type Preferences = ReturnType<typeof usePreferences>
