"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"

import type { TaskLang, TaskStrings } from "./dictionary"
import {
  FIELDS,
  formatDay,
  PRIORITIES,
  STATUSES,
  type Person,
  type Task,
  type TaskFields,
} from "./tasks"
import type { UpdateResult } from "./use-tasks"
import { useKeepFocus } from "./use-keep-focus"

export const selectClass =
  "h-10 min-w-0 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const LABELS = {
  title: "name",
  description: "description",
  status: "status",
  priority: "priority",
  assigneeId: "assignee",
  due: "due",
} as const

type Props = {
  /** The task as it is now. */
  task: Task
  gone: boolean
  people: Person[]
  lang: TaskLang
  t: TaskStrings
  onSave: (changes: Partial<TaskFields>) => Promise<UpdateResult>
  onClose: () => void
}

/**
 * `base` is what the user started from, `draft` what they have typed. A field
 * changed elsewhere is taken over quietly unless the user changed it too.
 */
export function TaskSheet({ task, gone, people, lang, t, onSave, onClose }: Props) {
  const [edit, setEdit] = React.useState({ base: task, draft: task })
  const [busy, setBusy] = React.useState(false)
  useKeepFocus(busy)
  const [failure, setFailure] = React.useState("")
  const [untitled, setUntitled] = React.useState(false)
  const running = React.useRef(false)
  const titleInput = React.useRef<HTMLInputElement>(null)
  const { base, draft } = edit

  // While saving, `task` shows our own change; it may yet be refused.
  const conflicts = busy ? [] : FIELDS.filter((f) => task[f] !== base[f] && draft[f] !== base[f] && draft[f] !== task[f])
  const quiet = busy
    ? []
    : FIELDS.filter((f) => task[f] !== base[f] && (draft[f] === base[f] || draft[f] === task[f]))
  const adopt = (fields: readonly (typeof FIELDS)[number][], takeValue: boolean) =>
    setEdit((now) => {
      const nextBase: Record<string, string> = { ...now.base }
      const nextDraft: Record<string, string> = { ...now.draft }
      for (const field of fields) {
        nextBase[field] = task[field]
        if (takeValue) nextDraft[field] = task[field]
      }
      return { base: nextBase as Task, draft: nextDraft as Task }
    })
  if (quiet.length) adopt(quiet, true)

  const set = (changes: Partial<Task>) => {
    setFailure("")
    setEdit((now) => ({ ...now, draft: { ...now.draft, ...changes } }))
  }
  const shown = (field: (typeof FIELDS)[number]) => {
    const value = task[field]
    if (field === "status" || field === "priority") return t[value as Task["status"] | Task["priority"]]
    if (field === "assigneeId") return people.find((p) => p.id === value)?.name ?? t.nobody
    if (field === "due") return value ? formatDay(value, lang) : t.undated
    return value
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (running.current || gone || conflicts.length) return
    if (!draft.title.trim()) {
      setUntitled(true)
      return titleInput.current?.focus()
    }
    const changes: Record<string, string> = {}
    for (const field of FIELDS) if (draft[field] !== base[field]) changes[field] = draft[field]
    if (!Object.keys(changes).length) return onClose()
    running.current = true
    setBusy(true)
    setFailure("")
    const result = await onSave(changes as Partial<TaskFields>)
    running.current = false
    setBusy(false)
    if (result.ok) return onClose()
    setFailure(result.error ?? t.saveFailed)
  }

  const field = "flex min-w-0 flex-col gap-1 text-sm font-medium"

  return (
    <Sheet
      open
      onOpenChange={(open: boolean) => {
        if (!open && !running.current) onClose()
      }}
    >
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        dir={lang === "ar" ? "rtl" : "ltr"}
        showCloseButton={false}
        className="w-full gap-3 overflow-y-auto p-4 text-start sm:max-w-md"
      >
        <SheetTitle className="m-0 text-lg font-semibold tracking-normal">{t.details}</SheetTitle>
        <SheetDescription className="sr-only">{task.title}</SheetDescription>
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          <label className={field}>
            {t.name}
            <Input ref={titleInput} name="title" className="h-10" maxLength={200} value={draft.title} readOnly={busy} aria-invalid={(untitled && !draft.title.trim()) || undefined} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className={field}>
            {t.description}
            <Textarea name="description" className="min-h-24" maxLength={2000} value={draft.description} readOnly={busy} onChange={(e) => set({ description: e.target.value })} />
          </label>
          <label className={field}>
            {t.status}
            <select name="status" className={selectClass} value={draft.status} disabled={busy} onChange={(e) => set({ status: STATUSES.find((s) => s === e.target.value) })}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t[status]}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            {t.priority}
            <select name="priority" className={selectClass} value={draft.priority} disabled={busy} onChange={(e) => set({ priority: PRIORITIES.find((p) => p === e.target.value) })}>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {t[priority]}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            {t.assignee}
            <select name="assigneeId" className={selectClass} value={draft.assigneeId} disabled={busy} onChange={(e) => set({ assigneeId: e.target.value })}>
              <option value="">{t.nobody}</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            {t.due}
            <Input name="due" type="date" className="h-10" value={draft.due} readOnly={busy} onChange={(e) => set({ due: e.target.value })} />
          </label>

          {conflicts.length > 0 && (
            <div role="alert" data-slot="task-conflict" className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
              <div className="font-medium">
                {t.conflict.replace("{fields}", conflicts.map((f) => t[LABELS[f]]).join(lang === "ar" ? "، " : ", "))}
              </div>
              {conflicts.map((f) => (
                <div key={f} className="break-words whitespace-pre-line">
                  {t[LABELS[f]]}: {t.theirs.replace("{value}", shown(f))}
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="h-10" onClick={() => adopt(conflicts, false)}>
                  {t.keepMine}
                </Button>
                <Button type="button" variant="outline" className="h-10" onClick={() => adopt(conflicts, true)}>
                  {t.takeTheirs}
                </Button>
              </div>
            </div>
          )}
          {(gone || failure || (untitled && !draft.title.trim())) && (
            <div role="alert" className="text-sm text-destructive">
              {gone ? t.gone : failure || t.titleNeeded}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={onClose}>
              {t.close}
            </Button>
            <Button type="submit" className="h-10" disabled={busy || gone || conflicts.length > 0}>
              {busy ? t.saving : t.save}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
