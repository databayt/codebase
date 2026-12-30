"use client"

import * as React from "react"

import { createSaver, summarize, type NoteVersion, type SaveNote } from "./saver"

export type NoteSummary = {
  id: string
  title: string
  preview: string
  /** ISO instant. */
  updatedAt: string
  pinned?: boolean
}

export type Note = NoteVersion & {
  id: string
  /** Shown, but not editable. Your server must still refuse the change. */
  readOnly?: boolean
}

type Failed = { ok: false; error?: string }
type Done = { ok: true } | Failed

export type UseNotesOptions = {
  loadNotes: (query: string) => Promise<{ ok: true; notes: NoteSummary[] } | Failed>
  loadNote: (id: string) => Promise<{ ok: true; note: Note } | Failed>
  saveNote: SaveNote
  /** Leave a call out to remove that action. */
  createNote?: () => Promise<{ ok: true; note: Note } | Failed>
  deleteNote?: (id: string) => Promise<Done>
  /** Puts a deleted note back. Without it there is no Undo. */
  restoreNote?: (id: string) => Promise<Done>
  pinNote?: (id: string, pinned: boolean) => Promise<Done>
  /** Milliseconds of quiet before a save. */
  delay?: number
}

async function settle<T extends { ok: boolean }>(call: () => Promise<T>): Promise<T | Failed> {
  try {
    return await call()
  } catch {
    return { ok: false }
  }
}

export type NoteAction = "create" | "delete" | "restore" | "pin"

/** The list, the open note and its saving, without any markup. */
export function useNotes(options: UseNotesOptions) {
  const calls = React.useRef(options)
  const [saver] = React.useState(() => createSaver(options.saveNote, options.delay))
  React.useEffect(() => {
    calls.current = options
    saver.configure(options.saveNote, options.delay ?? 800)
  })
  React.useSyncExternalStore(saver.subscribe, saver.changes, () => 0)

  // Leaving the page or unmounting must not drop the last keystrokes.
  React.useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!saver.hasUnsaved()) return
      saver.flushAll()
      event.preventDefault()
    }
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("beforeunload", warn)
      saver.flushAll()
    }
  }, [saver])

  const [query, setQuery] = React.useState("")
  const [version, setVersion] = React.useState(0)
  const [list, setList] = React.useState<{ key: string; notes: NoteSummary[]; error?: string | true } | null>(null)
  const key = JSON.stringify([query, version])

  React.useEffect(() => {
    let wanted = true
    void settle(() => calls.current.loadNotes(query)).then((result) => {
      if (!wanted) return
      setList((old) =>
        result.ok
          ? { key, notes: result.notes }
          : { key, notes: old?.notes ?? [], error: result.error ?? true }
      )
    })
    return () => {
      wanted = false
    }
  }, [key, query])

  const [openId, setOpenId] = React.useState<string | null>(null)
  const [attempt, setAttempt] = React.useState(0)
  const [answer, setAnswer] = React.useState<{
    id: string
    note?: Note
    error?: string | true
  } | null>(null)

  React.useEffect(() => {
    if (openId === null) return
    let wanted = true
    const stamp = saver.stamp(openId)
    void settle(() => calls.current.loadNote(openId)).then((result) => {
      if (!wanted) return
      if (!result.ok) return setAnswer({ id: openId, error: result.error ?? true })
      saver.adopt(openId, result.note, stamp)
      setAnswer({ id: openId, note: result.note })
    })
    return () => {
      wanted = false
    }
  }, [openId, attempt, saver])

  function open(id: string | null) {
    if (openId !== null && openId !== id) void saver.flush(openId)
    setOpenId(id)
    setAttempt((n) => n + 1)
  }

  const [busy, setBusy] = React.useState<NoteAction | null>(null)
  const [failure, setFailure] = React.useState<{ action: NoteAction; error?: string } | null>(null)
  const [deleted, setDeleted] = React.useState<{ id: string; title: string } | null>(null)
  const working = React.useRef(false)

  /** One list action at a time, so a double click acts once. */
  async function act(action: NoteAction, work: () => Promise<Done>) {
    if (working.current) return false
    working.current = true
    setBusy(action)
    setFailure(null)
    const result = await settle(work)
    working.current = false
    setBusy(null)
    if (!result.ok) setFailure({ action, error: result.error })
    return result.ok
  }

  const edit = (change: (notes: NoteSummary[]) => NoteSummary[]) =>
    setList((old) => old && { ...old, notes: change(old.notes) })
  const reload = () => setVersion((v) => v + 1)

  // What has been typed shows in the list before the server knows it.
  const notes = (list?.notes ?? [])
    .map((note) => {
      const doc = saver.doc(note.id)
      return doc && doc.status !== "clean" ? { ...note, ...summarize(doc.draft) } : note
    })
    .sort(
      (a, b) =>
        Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt.localeCompare(a.updatedAt)
    )

  const doc = openId === null ? undefined : saver.doc(openId)

  return {
    notes,
    loading: list?.key !== key,
    loadError: list?.key === key ? list.error : undefined,
    reload,
    query,
    setQuery,
    openId,
    open,
    doc,
    readOnly: answer?.id === openId ? Boolean(answer?.note?.readOnly) : true,
    noteError: answer?.id === openId && !doc ? answer?.error : undefined,
    edit: (body: string) => openId !== null && saver.edit(openId, body),
    flush: () => openId !== null && void saver.flush(openId),
    keepMine: () => openId !== null && saver.keepMine(openId),
    takeTheirs: () => openId !== null && saver.takeTheirs(openId),
    busy,
    failure,
    deleted,
    async create() {
      let made: Note | undefined
      const ok = await act("create", async () => {
        const result = await calls.current.createNote!()
        if (result.ok) made = result.note
        return result
      })
      if (!ok || !made) return false
      saver.adopt(made.id, made, saver.stamp(made.id))
      setAnswer({ id: made.id, note: made })
      setQuery("")
      reload()
      open(made.id)
      return true
    },
    async remove(id: string) {
      const title = notes.find((n) => n.id === id)?.title ?? ""
      const ok = await act("delete", async () => {
        // After any save on its way, so the note can't come back by itself.
        await saver.flush(id)
        saver.hold(id, true)
        const result = await settle(() => calls.current.deleteNote!(id))
        if (!result.ok) {
          saver.hold(id, false)
          // Typed while the delete was on its way; its own timer was skipped.
          void saver.flush(id)
        }
        return result
      })
      if (!ok) return false
      edit((all) => all.filter((n) => n.id !== id))
      setOpenId((current) => (current === id ? null : current))
      setDeleted({ id, title })
      return true
    },
    async restore() {
      if (!deleted) return
      const { id } = deleted
      const ok = await act("restore", () => calls.current.restoreNote!(id))
      if (!ok) return
      setDeleted(null)
      // Anything that could not be saved before the delete goes now.
      saver.hold(id, false)
      void saver.flush(id)
      reload()
    },
    dismissDeleted: () => setDeleted(null),
    async pin(id: string, pinned: boolean) {
      const set = (value: boolean) =>
        edit((all) => all.map((n) => (n.id === id ? { ...n, pinned: value } : n)))
      if (working.current) return
      set(pinned)
      if (!(await act("pin", () => calls.current.pinNote!(id, pinned)))) set(!pinned)
    },
  }
}
