"use client"

import * as React from "react"
import { Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"

import { fill, type CourseStrings } from "./dictionary"
import { clock, newKey } from "./logic"
import type { AddNoteRequest, AddNoteResult, Answer, CourseNote } from "./types"

type Draft = { text: string; at: number | null; failed?: string }

export type NotesOptions = {
  courseId: string
  notes: CourseNote[]
  onAddNote?: (request: AddNoteRequest) => Promise<AddNoteResult>
  onDeleteNote?: (request: { courseId: string; id: string }) => Promise<Answer>
  failedText: string
}

/**
 * Drafts and writes live above the lessons, so a switch loses no typing and a
 * late answer can only change the lesson it was about.
 */
export function useNotes({ courseId, notes, onAddNote, onDeleteNote, failedText }: NotesOptions) {
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [added, setAdded] = React.useState<CourseNote[]>([])
  const [removed, setRemoved] = React.useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = React.useState<ReadonlySet<string>>(new Set())
  const [deleteFailure, setDeleteFailure] = React.useState<{ id: string; text: string }>()
  const running = React.useRef(new Set<string>())
  /** Kept across a failure, so a retry of the same words sends the same key. */
  const keys = React.useRef(new Map<string, { of: string; key: string }>())

  // The app's list has caught up: from here on it decides.
  const caught = added.filter((a) => notes.some((n) => n.id === a.id))
  if (caught.length) setAdded(added.filter((a) => !caught.includes(a)))

  // Once the app has dropped it, the id is free to come back.
  const gone = [...removed].filter((id) => !notes.some((n) => n.id === id))
  if (gone.length) setRemoved(new Set([...removed].filter((id) => !gone.includes(id))))

  const list = [...notes, ...added.filter((a) => !caught.includes(a))].filter((n) => !removed.has(n.id))

  const toggle = (id: string, on: boolean) => {
    if (on) running.current.add(id)
    else running.current.delete(id)
    setBusy(new Set(running.current))
  }

  async function add(lessonId: string) {
    const draft = drafts[lessonId]
    const text = draft?.text.trim()
    const flag = `add:${lessonId}`
    if (!text || !onAddNote || running.current.has(flag)) return
    // The same words at another time are another note.
    const of = JSON.stringify([draft.at, text])
    let key = keys.current.get(lessonId)
    if (key?.of !== of) keys.current.set(lessonId, (key = { of, key: newKey() }))
    toggle(flag, true)
    let result: AddNoteResult
    try {
      result = await onAddNote({ courseId, lessonId, at: draft.at, text, idempotencyKey: key.key })
    } catch {
      result = { ok: false }
    }
    toggle(flag, false)
    if (result.ok) {
      const note = { id: result.id, lessonId, at: draft.at, text }
      keys.current.delete(lessonId)
      setAdded((all) => [...all, note])
      setRemoved((all) => new Set([...all].filter((id) => id !== note.id)))
      // Words typed during the call stay.
      setDrafts((all) => (all[lessonId]?.text.trim() === text ? { ...all, [lessonId]: { text: "", at: null } } : all))
    } else {
      const failed = result.error ?? failedText
      setDrafts((all) => ({ ...all, [lessonId]: { ...all[lessonId], failed } }))
    }
  }

  async function remove(id: string) {
    if (!onDeleteNote || running.current.has(id)) return false
    toggle(id, true)
    setDeleteFailure(undefined)
    let result: Answer
    try {
      result = await onDeleteNote({ courseId, id })
    } catch {
      result = { ok: false }
    }
    toggle(id, false)
    if (result.ok) {
      setAdded((all) => all.filter((a) => a.id !== id))
      if (notes.some((n) => n.id === id)) setRemoved((all) => new Set(all).add(id))
    } else setDeleteFailure({ id, text: result.error ?? failedText })
    return result.ok
  }

  return {
    list,
    drafts,
    busy,
    deleteFailure,
    add,
    remove,
    type(lessonId: string, text: string, now: number | null) {
      setDrafts((all) => {
        const old = all[lessonId]
        // The time is where the writing began, not where the video got to.
        return { ...all, [lessonId]: { text, at: old?.text ? old.at : now } }
      })
    },
  }
}

export function Notes({
  lessonId,
  store,
  now,
  onJump,
  canDelete,
  t,
}: {
  lessonId: string
  store: ReturnType<typeof useNotes>
  now: () => number | null
  onJump: (seconds: number) => void
  canDelete: boolean
  t: CourseStrings
}) {
  const field = React.useRef<HTMLTextAreaElement>(null)
  const draft = store.drafts[lessonId]
  const sending = store.busy.has(`add:${lessonId}`)
  const list = store.list.filter((n) => n.lessonId === lessonId).sort((a, b) => (a.at ?? 0) - (b.at ?? 0))
  const submit = () => {
    void store.add(lessonId)
    field.current?.focus()
  }

  return (
    <div data-slot="course-notes" className="space-y-2">
      <div className="font-semibold">{t.notes}</div>
      <textarea
        ref={field}
        dir="auto"
        rows={2}
        maxLength={2000}
        value={draft?.text ?? ""}
        aria-label={t.newNote}
        placeholder={t.newNote}
        onChange={(e) => store.type(lessonId, e.target.value, now())}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit()
        }}
        className="border-input bg-background focus-visible:ring-ring w-full rounded-md border p-2 text-start text-sm outline-none focus-visible:ring-2"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={sending || !draft?.text.trim()} onClick={submit}>
          {sending ? t.saving : t.addNote}
        </Button>
        {draft?.text && draft.at !== null ? (
          <span className="text-muted-foreground text-xs">{fill(t.noteAt, { time: clock(draft.at) })}</span>
        ) : null}
      </div>
      {draft?.failed ? (
        <div role="alert" className="text-destructive text-sm">
          {draft.failed}
        </div>
      ) : null}
      {store.deleteFailure && list.some((n) => n.id === store.deleteFailure?.id) ? (
        <div role="alert" className="text-destructive text-sm">
          {store.deleteFailure.text}
        </div>
      ) : null}
      <ul className="m-0 list-none divide-y p-0">
        {list.map((note) => (
          <li key={note.id} className="m-0 flex items-start gap-2 py-2 text-sm">
            {note.at !== null ? (
              <Button variant="outline" size="sm" aria-label={fill(t.jumpTo, { time: clock(note.at) })} onClick={() => onJump(note.at!)}>
                <span dir="ltr" className="tabular-nums">
                  {clock(note.at)}
                </span>
              </Button>
            ) : null}
            <span dir="auto" className="min-w-0 flex-1 pt-1 text-start break-words whitespace-pre-wrap">
              {note.text}
            </span>
            {canDelete ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.deleteNote}
                disabled={store.busy.has(note.id)}
                onClick={async () => {
                  field.current?.focus()
                  await store.remove(note.id)
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
