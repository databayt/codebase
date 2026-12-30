"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

import type { TimetableStrings } from "./dictionary"
import {
  clock,
  contentOf,
  dayName,
  findClashes,
  type LessonDraft,
  type TimetableClash,
  type TimetableLesson,
  type TimetableName,
  type TimetablePeriod,
} from "./logic"
import type { Change, Outcome } from "./use-timetable"

export type DialogTarget = {
  /** Absent for a new lesson. */
  lessonId?: string
  draft: LessonDraft
  removing?: boolean
}

type Props = {
  target: DialogTarget
  /** The lesson as shown now; undefined once it has gone. */
  lesson?: TimetableLesson
  lessons: TimetableLesson[]
  periods: TimetablePeriod[]
  days: number[]
  groups: TimetableName[]
  teachers: TimetableName[]
  rooms: TimetableName[]
  canSave: boolean
  canRemove: boolean
  busy: boolean
  timeZone: string
  lang: string
  dir: "ltr" | "rtl"
  t: TimetableStrings
  describe: (clash: TimetableClash) => string
  run: (change: Change) => Promise<Outcome | null>
  tried: (change: Change) => boolean
  onDone: (at: LessonDraft, message: string) => void
  onClose: () => void
}

export function LessonDialog(props: Props) {
  const { target, lesson, periods, t, lang, busy } = props
  const editing = Boolean(target.lessonId)
  const [form, setForm] = React.useState<LessonDraft>(target.draft)
  const [seen, setSeen] = React.useState(lesson && contentOf(lesson))
  const [changed, setChanged] = React.useState(false)
  const [ask, setAsk] = React.useState(Boolean(target.removing))
  const [needSubject, setNeedSubject] = React.useState(false)
  const [refused, setRefused] = React.useState<{ error?: string; clashes?: TimetableClash[] } | null>(null)
  const [sending, setSending] = React.useState(false)
  const lock = React.useRef(false)
  const problems = React.useRef<HTMLDivElement>(null)
  const id = React.useId()

  // The app's own change wins over the form, but not this dialog's own call.
  if (!sending && !busy && lesson && seen !== contentOf(lesson)) {
    setSeen(contentOf(lesson))
    setForm(lesson)
    setChanged(true)
  }

  const gone = editing && !lesson && !sending
  const set = (change: Partial<LessonDraft>) => {
    // The dialog closes when the answer comes, and this would be lost with it.
    if (lock.current) return
    setForm((old) => ({ ...old, ...change }))
    setRefused(null)
    setNeedSubject(false)
  }

  const draft = { ...form, subject: form.subject.trim() }
  const change: Change = lesson
    ? { type: "update", lesson: { ...draft, id: lesson.id }, was: lesson }
    : { type: "place", draft }
  // A lesson exactly like one already tried from here is that one, not a clash.
  const others = props.tried(change) ? props.lessons.filter((l) => contentOf(l) !== contentOf(draft)) : props.lessons
  const local = gone || sending ? [] : findClashes(draft, others, periods, target.lessonId)
  const clashes = local.length ? local : (refused?.clashes ?? [])

  async function send(next: Change, message: string, at: LessonDraft) {
    if (lock.current) return
    lock.current = true
    setSending(true)
    setRefused(null)
    const result = await props.run(next)
    lock.current = false
    setSending(false)
    if (!result) return setRefused({ error: t.stillSaving })
    if (result.ok) props.onDone(at, message)
    else setRefused({ error: result.error ?? t.failed, clashes: result.clashes })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (gone || !props.canSave) return
    if (!draft.subject) {
      setNeedSubject(true)
      return document.getElementById(`${id}-subject`)?.focus()
    }
    if (local.length) return problems.current?.focus()
    if (lesson && contentOf(lesson) === contentOf(draft) && !props.tried(change)) return props.onClose()
    void send(change, "", draft)
  }

  const select = (
    name: "day" | "periodId" | "groupId" | "teacherId" | "roomId",
    label: string,
    options: [string, string][]
  ) => (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={`${id}-${name}`} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <NativeSelect
        id={`${id}-${name}`}
        className="w-full"
        value={String(form[name] ?? "")}
        disabled={!props.canSave}
        onChange={(e) =>
          set({ [name]: name === "day" ? Number(e.target.value) : e.target.value || undefined })
        }
      >
        {options.map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  )
  const named = (list: TimetableName[]) => list.map((n): [string, string] => [n.id, n.name])

  return (
    <Dialog open onOpenChange={(open: boolean) => !open && !lock.current && props.onClose()}>
      <DialogContent dir={props.dir} showCloseButton={false} className="flex max-h-[90dvh] flex-col gap-3 overflow-y-auto p-4 text-start">
        <DialogTitle className="m-0 text-base leading-snug font-semibold">{editing ? t.editLesson : t.newLesson}</DialogTitle>
        <DialogDescription className="m-0 text-xs">{t.dialogNote.replace("{zone}", props.timeZone)}</DialogDescription>
        {changed && !gone && <div role="status" className="text-sm">{t.changed}</div>}
        {gone ? (
          <>
            <div role="alert" className="text-sm">{t.gone}</div>
            <Button type="button" variant="outline" autoFocus className="self-end" onClick={props.onClose}>
              {t.close}
            </Button>
          </>
        ) : (
          <form noValidate onSubmit={submit} className="flex flex-col gap-3">
            <div className="grid gap-1">
              <label htmlFor={`${id}-subject`} className="text-xs font-medium text-muted-foreground">
                {t.subject}
              </label>
              <Input
                id={`${id}-subject`}
                autoFocus={!target.removing}
                dir="auto"
                maxLength={120}
                readOnly={!props.canSave || sending}
                aria-invalid={needSubject}
                value={form.subject}
                onChange={(e) => set({ subject: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
                }}
              />
              {needSubject && <div role="alert" className="text-xs text-destructive">{t.needSubject}</div>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {select("day", t.day, props.days.map((d) => [String(d), dayName(d, lang)]))}
              {select(
                "periodId",
                t.period,
                periods.filter((p) => !p.isBreak).map((p) => [p.id, `${p.name} (${clock(p.start, lang)})`])
              )}
              {select("groupId", t.group, named(props.groups))}
              {select("teacherId", t.teacher, [["", t.none], ...named(props.teachers)])}
              {select("roomId", t.room, [["", t.none], ...named(props.rooms)])}
            </div>
            {(clashes.length > 0 || refused) && (
              <div ref={problems} tabIndex={-1} role="alert" data-slot="timetable-clashes" className="rounded-md border border-destructive/40 p-2 text-sm text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                {clashes.length > 0 ? (
                  <>
                    <strong>{t.clashTitle}</strong>
                    {clashes.map((clash, i) => (
                      <div key={i}>{props.describe(clash)}</div>
                    ))}
                  </>
                ) : (
                  refused?.error
                )}
              </div>
            )}
            {ask ? (
              <div role="group" aria-labelledby={`${id}-ask`} className="grid gap-2 border-t pt-3">
                <div id={`${id}-ask`} role="status" className="text-sm">{t.removeAsk}</div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    autoFocus
                    onClick={() => {
                      if (lock.current) return
                      // This button goes away, so the focus moves first.
                      document.getElementById(`${id}-subject`)?.focus()
                      setAsk(false)
                    }}
                  >
                    {t.keep}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    aria-disabled={sending}
                    onClick={() =>
                      lesson && void send({ type: "remove", lesson }, t.removed.replace("{subject}", lesson.subject), lesson)
                    }
                  >
                    {sending ? t.saving : t.removeYes}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
                {editing && props.canRemove && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="me-auto text-destructive"
                    onClick={(e) => {
                      if (lock.current) return
                      e.currentTarget.closest<HTMLElement>("[role=dialog]")?.focus()
                      setAsk(true)
                    }}
                  >
                    {t.remove}
                  </Button>
                )}
                <Button type="button" variant="outline" aria-disabled={sending} onClick={() => !lock.current && props.onClose()}>
                  {props.canSave ? t.cancel : t.close}
                </Button>
                {props.canSave && (
                  <Button type="submit" aria-disabled={sending} className="aria-disabled:opacity-60">
                    {sending ? t.saving : t.save}
                  </Button>
                )}
              </div>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
