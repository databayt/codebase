"use client"

import * as React from "react"

import {
  emptyDraft,
  findDuplicates,
  mergeDraft,
  newKey,
  same,
  toDraft,
  toFields,
  type Draft,
} from "./logic"
import type { DirectoryEntry, DirectorySaveRequest, DirectorySaveResult } from "./types"

/** What the second pane shows. `id` is null for nothing and for a new record. */
export type Target = { id: string | null; editing: boolean }

export type Options = {
  entries: DirectoryEntry[]
  defaultKind: string
  save?: (request: DirectorySaveRequest) => Promise<DirectorySaveResult>
  onSaved: (entry: DirectoryEntry) => void
  selectedId?: string | null
  onSelectedIdChange?: (id: string | null) => void
  failedText: string
  savedText: string
  onMove: (target: Target) => void
}

type Form = { draft: Draft; base: Draft; clashes: (keyof Draft)[] }

/**
 * Which record is open and what is being typed about it. Leaving unsaved typing
 * always asks first, whether the user or the app wants to move.
 */
export function useEditor(options: Options) {
  const { entries, selectedId } = options
  const [at, setAt] = React.useState<Target>({ id: selectedId ?? null, editing: false })
  const [form, setForm] = React.useState<Form | null>(null)
  const [wanted, setWanted] = React.useState<(Target & { fromApp?: boolean }) | null>(null)
  const [given, setGiven] = React.useState(selectedId)
  const [state, setState] = React.useState({ busy: false, failure: "", tried: false, notice: "" })
  const running = React.useRef(false)
  const attempt = React.useRef({ of: "", key: "" })
  const asked = React.useRef(selectedId)
  React.useEffect(() => {
    asked.current = selectedId
  })

  const entry = entries.find((e) => e.id === at.id)
  const dirty = !!form && !same(form.draft, form.base)
  const gone = at.editing && at.id !== null && !entry

  function open(target: Target) {
    const record = entries.find((e) => e.id === target.id)
    const draft = target.editing
      ? record
        ? toDraft(record)
        : emptyDraft(options.defaultKind)
      : null
    setAt(target)
    setForm(draft && { draft, base: draft, clashes: [] })
    setWanted(null)
    setState({ busy: false, failure: "", tried: false, notice: "" })
    attempt.current = { of: "", key: "" }
  }

  // The app chose a record: it is a request to move like any other.
  if (given !== selectedId) {
    setGiven(selectedId)
    const target = { id: selectedId ?? null, editing: false }
    // It changed its mind back to what is open.
    if (target.id === at.id && wanted?.fromApp) setWanted(null)
    if (selectedId !== undefined && target.id !== at.id) {
      if (dirty || state.busy) setWanted({ ...target, fromApp: true })
      else {
        setAt(target)
        setForm(null)
        setState({ busy: false, failure: "", tried: false, notice: "" })
      }
    }
  }

  // The record being edited changed under us.
  if (form && entry && at.editing && !state.busy) {
    const theirs = toDraft(entry)
    if (!same(theirs, form.base)) {
      const merged = mergeDraft(form.draft, form.base, theirs)
      setForm({ draft: merged.draft, base: theirs, clashes: merged.clashes })
    }
  }
  // Nothing typed, and the record is gone: there is nothing to keep open.
  if (gone && !dirty && !state.busy) {
    setAt({ id: at.id, editing: false })
    setForm(null)
  }

  // A move the app asked for, with nothing left to lose.
  if (wanted?.fromApp && !dirty && !state.busy) {
    setAt(wanted)
    setForm(null)
    setWanted(null)
  }

  function go(target: Target) {
    if (running.current) return
    if (dirty) return setWanted(target)
    open(target)
    if (target.id !== at.id) options.onSelectedIdChange?.(target.id)
    options.onMove(target)
  }

  function discard() {
    const target = wanted!
    open(target)
    if (target.id !== at.id) options.onSelectedIdChange?.(target.id)
    options.onMove(target)
  }

  async function submit() {
    if (!form || running.current || !options.save) return
    const fields = toFields(form.draft)
    if (!fields.name) return setState((now) => ({ ...now, tried: true }))
    const id = gone ? undefined : (at.id ?? undefined)
    if (id && same(fields, toFields(form.base))) {
      open({ id, editing: false })
      return options.onMove({ id, editing: false })
    }
    const of = JSON.stringify([id, fields])
    if (attempt.current.of !== of) attempt.current = { of, key: newKey() }
    running.current = true
    const before = asked.current
    setState({ busy: true, failure: "", tried: true, notice: "" })
    let result: DirectorySaveResult
    try {
      result = await options.save({ id, fields, idempotencyKey: attempt.current.key })
    } catch {
      result = { ok: false }
    }
    running.current = false
    if (!result.ok) {
      const failure = result.error ?? options.failedText
      return setState((now) => ({ ...now, busy: false, failure }))
    }
    options.onSaved({ ...fields, id: result.id })
    setForm(null)
    setState({ busy: false, failure: "", tried: false, notice: options.savedText })
    // The app asked for another record while this was saving: that move stands.
    if (asked.current !== before) return
    setAt({ id: result.id, editing: false })
    options.onSelectedIdChange?.(result.id)
    options.onMove({ id: result.id, editing: false })
  }

  return {
    at,
    entry,
    form,
    wanted,
    dirty,
    gone,
    ...state,
    // While a new record is being saved, the app may already list it.
    duplicates: form && !state.busy
      ? findDuplicates(toFields(form.draft), entries, at.id ?? undefined)
      : [],
    go,
    discard,
    stay: () => setWanted(null),
    submit,
    change(changes: Partial<Draft>) {
      setState((now) => ({ ...now, failure: "" }))
      setForm((now) => now && { ...now, draft: { ...now.draft, ...changes } })
    },
    useTheirs() {
      setForm(
        (now) =>
          now && {
            ...now,
            draft: {
              ...now.draft,
              ...Object.fromEntries(now.clashes.map((key) => [key, now.base[key]])),
            },
            clashes: [],
          }
      )
    },
    /** After a removal. */
    close() {
      open({ id: null, editing: false })
      options.onSelectedIdChange?.(null)
    },
  }
}
