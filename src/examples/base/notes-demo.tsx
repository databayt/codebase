"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Notes, type NoteSummary } from "@/registry/bases/base/blocks/notes/components/notes"
import { summarize } from "@/registry/bases/base/blocks/notes/components/notes/saver"

const TEXT = {
  en: [
    "Shopping list\nClay, two brushes, masking tape",
    "Ideas for spring\nA shelf by the window for seedlings",
    "Call the carpenter\nAsk about the oak boards",
  ],
  ar: [
    "قائمة المشتريات\nصلصال وفرشاتان وشريط لاصق",
    "أفكار للربيع\nرف بجانب النافذة للشتلات",
    "الاتصال بالنجار\nالسؤال عن ألواح البلوط",
  ],
}

type Stored = { id: string; body: string; updatedAt: string; pinned: boolean; deleted: boolean }

const pause = () => new Promise((resolve) => setTimeout(resolve, 500))

export default function NotesDemo() {
  const params = useParams<{ lang?: string }>()
  const seed = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database.
  const store = React.useRef<Stored[] | null>(null)
  const all = () =>
    (store.current ??= seed.map((body, i) => ({
      id: `note-${i}`,
      body,
      updatedAt: new Date(Date.UTC(2026, 2, 20 - i, 9)).toISOString(),
      pinned: i === 2,
      deleted: false,
    })))
  const find = (id: string) => all().find((note) => note.id === id)!
  const change = async (id: string, edit: Partial<Stored>) => {
    await pause()
    Object.assign(find(id), edit)
    return { ok: true as const }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <Notes
        timeZone="UTC"
        loadNotes={async (query) => {
          await pause()
          const notes: NoteSummary[] = all()
            .filter((n) => !n.deleted && n.body.toLowerCase().includes(query.toLowerCase()))
            .map(({ id, body, updatedAt, pinned }) => ({ id, updatedAt, pinned, ...summarize(body) }))
          return { ok: true, notes }
        }}
        loadNote={async (id) => {
          await pause()
          return { ok: true, note: { id, body: find(id).body } }
        }}
        saveNote={(id, { body }) => change(id, { body, updatedAt: new Date().toISOString() })}
        createNote={async () => {
          await pause()
          const id = `note-${all().length}`
          all().push({ id, body: "", updatedAt: new Date().toISOString(), pinned: false, deleted: false })
          return { ok: true, note: { id, body: "" } }
        }}
        deleteNote={(id) => change(id, { deleted: true })}
        restoreNote={(id) => change(id, { deleted: false })}
        pinNote={(id, pinned) => change(id, { pinned })}
      />
    </div>
  )
}
