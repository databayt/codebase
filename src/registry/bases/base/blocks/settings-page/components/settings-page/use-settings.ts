"use client"

import * as React from "react"

import type {
  SettingsField,
  SettingsSaveRequest,
  SettingsSaveResult,
  SettingsValue,
} from "./types"
import { equal, problemOf, valueOf, type Problem } from "./values"

/** What the user has in a control, and the app's value when they started. */
type Edit = { value: SettingsValue; from: SettingsValue }
/** A value the server accepted, and what the app's own values said then. */
type Held = { value: SettingsValue; seen: SettingsValue }

type State = {
  edits: Record<string, Edit>
  held: Record<string, Held>
  /** The values on their way to the server. */
  sending: Record<string, SettingsValue> | null
  errors: Record<string, string>
  failure: string
  saved: boolean
}

export type Options = {
  fields: SettingsField[]
  values: Record<string, SettingsValue>
  save: (request: SettingsSaveRequest) => Promise<SettingsSaveResult>
  problems: Record<Problem, string>
  failedText: string
}

export function useSettings({ fields, values, save, problems, failedText }: Options) {
  const [state, setState] = React.useState<State>({
    edits: {},
    held: {},
    sending: null,
    errors: {},
    failure: "",
    saved: false,
  })
  const [uploading, setUploading] = React.useState<ReadonlySet<string>>(new Set())
  const running = React.useRef(false)
  // A newer pick, a discard or a removal makes an older upload's answer stale.
  const picks = React.useRef(new Map<string, number>())

  const fieldOf = (id: string) => fields.find((field) => field.id === id)
  const theirs = (id: string): SettingsValue => {
    const held = state.held[id]
    return held && equal(held.seen, values[id]) ? held.value : (values[id] ?? null)
  }

  // Overrides the app has moved past, and edits that now say what it says.
  const staleHeld = Object.keys(state.held).filter((id) => !equal(state.held[id].seen, values[id]))
  const staleEdits = Object.keys(state.edits).filter((id) => {
    const field = fieldOf(id)
    if (!field || field.readOnly) return true
    if (state.sending && id in state.sending) return false
    const edit = state.edits[id]
    // Kept as typed (a number may be half typed) until the app's value moves.
    if (equal(edit.from, theirs(id))) return false
    // Then it goes if it now says the same, or never really changed anything.
    const value = valueOf(field, edit.value)
    return equal(value, theirs(id)) || equal(value, edit.from)
  })
  if (staleHeld.length || staleEdits.length) {
    const held = { ...state.held }
    const edits = { ...state.edits }
    for (const id of staleHeld) delete held[id]
    for (const id of staleEdits) delete edits[id]
    setState({ ...state, held, edits })
  }

  const shown = (id: string): SettingsValue =>
    id in state.edits ? state.edits[id].value : theirs(id)
  const changed = fields.filter((field) => {
    const edit = state.edits[field.id]
    if (!edit || field.readOnly) return false
    if (state.sending && field.id in state.sending) return true
    return !equal(valueOf(field, edit.value), theirs(field.id))
  })
  // Changed by the user and, meanwhile, by someone else.
  const conflicts = changed.filter((field) => {
    const now = theirs(field.id)
    if (equal(state.edits[field.id].from, now)) return false
    return !(state.sending && field.id in state.sending && equal(state.sending[field.id], now))
  })

  function set(id: string, value: SettingsValue) {
    setState((now) => {
      const errors = { ...now.errors }
      delete errors[id]
      const from = now.edits[id] ? now.edits[id].from : theirs(id)
      return {
        ...now,
        edits: { ...now.edits, [id]: { value, from } },
        errors,
        failure: "",
        saved: false,
      }
    })
  }

  async function upload(field: SettingsField & { type: "image" }, file: File) {
    const pick = (picks.current.get(field.id) ?? 0) + 1
    picks.current.set(field.id, pick)
    setUploading((now) => new Set(now).add(field.id))
    let result: Awaited<ReturnType<typeof field.upload>>
    try {
      result = await field.upload(file)
    } catch {
      result = { ok: false }
    }
    if (picks.current.get(field.id) !== pick) return
    stopUpload(field.id)
    if (result.ok) return set(field.id, result.url)
    const error = result.error ?? failedText
    setState((now) => ({ ...now, errors: { ...now.errors, [field.id]: error } }))
  }

  function stopUpload(id: string) {
    setUploading((now) => {
      const next = new Set(now)
      next.delete(id)
      return next
    })
  }

  /** Resolves to the first field at fault, when there is one. */
  async function submit(): Promise<string | undefined> {
    if (running.current || uploading.size || conflicts.length || !changed.length) return
    const changes: Record<string, SettingsValue> = {}
    const previous: Record<string, SettingsValue> = {}
    const seen: Record<string, SettingsValue> = {}
    const wrong: Record<string, string> = {}
    for (const field of changed) {
      const value = valueOf(field, state.edits[field.id].value)
      const problem = problemOf(field, value)
      if (problem) {
        const limit =
          field.type === "number" ? (problem === "min" ? field.min : field.max) : undefined
        wrong[field.id] = problems[problem].replace("{value}", String(limit))
      }
      changes[field.id] = value
      previous[field.id] = theirs(field.id)
      seen[field.id] = values[field.id] ?? null
    }
    if (Object.keys(wrong).length) {
      setState((now) => ({ ...now, errors: wrong, failure: "" }))
      return Object.keys(wrong)[0]
    }
    running.current = true
    setState((now) => ({ ...now, sending: changes, errors: {}, failure: "", saved: false }))
    let result: SettingsSaveResult
    try {
      result = await save({ changes, previous })
    } catch {
      result = { ok: false }
    }
    running.current = false
    if (!result.ok) {
      const errors = result.errors ?? {}
      const first = fields.find((field) => errors[field.id])?.id
      const failure = result.error ?? (first ? "" : failedText)
      setState((now) => ({ ...now, sending: null, errors, failure }))
      return first
    }
    setState((now) => {
      const edits = { ...now.edits }
      const held = { ...now.held }
      for (const [id, value] of Object.entries(changes)) {
        held[id] = { value, seen: seen[id] }
        const edit = edits[id]
        const field = fieldOf(id)
        if (!edit || !field) continue
        // What was typed during the save is still unsaved.
        if (equal(valueOf(field, edit.value), value)) delete edits[id]
        else edits[id] = { value: edit.value, from: value }
      }
      return { ...now, sending: null, edits, held, saved: true }
    })
  }

  return {
    shown,
    theirs,
    set,
    upload,
    submit,
    changed,
    conflicts,
    uploading,
    saving: !!state.sending,
    errors: state.errors,
    failure: state.failure,
    saved: state.saved,
    clear(id: string) {
      picks.current.set(id, (picks.current.get(id) ?? 0) + 1)
      stopUpload(id)
      set(id, null)
    },
    keepMine(id: string) {
      setState((now) => ({
        ...now,
        edits: { ...now.edits, [id]: { value: now.edits[id].value, from: theirs(id) } },
      }))
    },
    takeTheirs(id: string) {
      setState((now) => {
        const edits = { ...now.edits }
        delete edits[id]
        return { ...now, edits }
      })
    },
    discard() {
      for (const [id, pick] of picks.current) picks.current.set(id, pick + 1)
      setUploading(new Set())
      setState((now) => ({ ...now, edits: {}, errors: {}, failure: "" }))
    },
  }
}

export type Settings = ReturnType<typeof useSettings>
