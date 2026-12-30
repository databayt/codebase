"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Plus, Printer } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

import { timetableDictionary, type TimetableLang, type TimetableStrings } from "./dictionary"
import { LessonDialog, type DialogTarget } from "./lesson-dialog"
import {
  clock,
  contentOf,
  dayName,
  FIELD,
  findClashes,
  minutesOf,
  weekOrder,
  zoneNow,
  type LessonDraft,
  type TimetableClash,
  type TimetableLesson,
  type TimetableName,
  type TimetablePeriod,
  type TimetableView,
  type ViewKind,
} from "./logic"
import { useTimetable, type Change, type TimetableActions } from "./use-timetable"

export type TimetableProps = TimetableActions & {
  periods: TimetablePeriod[]
  lessons: TimetableLesson[]
  groups: TimetableName[]
  teachers?: TimetableName[]
  rooms?: TimetableName[]
  /** First day of the week, 0 for Sunday. */
  firstDay?: number
  workingDays?: number[]
  /** The current instant, from your app. Without it nothing is marked as today. */
  now?: string
  /** The zone the period times are written in, such as `Etc/UTC`. */
  timeZone: string
  defaultView?: TimetableView
  onViewChange?: (view: TimetableView) => void
  lang?: TimetableLang
  strings?: Partial<TimetableStrings>
  className?: string
}

type Spot = { day: number; periodId: string }
const MON_FRI = [1, 2, 3, 4, 5]
// Black on white whatever the theme: paper has no dark mode.
const PRINT = `@media print {
  @page { size: A4 landscape; margin: 10mm }
  html, body { background: white !important }
  [data-slot=timetable], [data-slot=timetable] * { background: white !important; color: black !important; border-color: black !important }
  [data-slot=timetable] th[data-today] { text-decoration: underline }
}`

/** A week of lessons by group, teacher or room. New lessons need `onPlace`, and so on. */
export function Timetable(props: TimetableProps) {
  const { periods, groups, teachers = [], rooms = [], firstDay = 1, workingDays = MON_FRI, timeZone, className } = props
  const params = useParams<{ lang?: string }>()
  const lang: TimetableLang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const dir = lang === "ar" ? "rtl" : "ltr"
  const t = { ...timetableDictionary[lang], ...props.strings }
  const lists = { group: groups, teacher: teachers, room: rooms }

  const { lessons, busy, run, tried } = useTimetable(props.lessons, props)
  const [picked, setPicked] = React.useState<TimetableView>(props.defaultView ?? { kind: "group", id: "" })
  const [dialog, setDialog] = React.useState<DialogTarget | null>(null)
  const [moving, setMoving] = React.useState<string | null>(null)
  const [note, setNote] = React.useState<{ text: string; retry?: Change } | null>(null)
  const [cursor, setCursor] = React.useState<Spot | null>(null)
  const [focus, setFocus] = React.useState<(Spot & { id?: string }) | null>(null)
  const [tab, setTab] = React.useState<number | null>(null)
  const root = React.useRef<HTMLElement>(null)
  const status = React.useRef<HTMLDivElement>(null)
  const from = React.useRef<"grid" | "list">("grid")
  const id = React.useId()

  const days = weekOrder(firstDay, workingDays)
  const rows = [...periods].sort((a, b) => minutesOf(a.start) - minutesOf(b.start))
  const teaching = rows.filter((p) => !p.isBreak)
  const view = { kind: picked.kind, id: lists[picked.kind].some((n) => n.id === picked.id) ? picked.id : (lists[picked.kind][0]?.id ?? "") }
  const visible = lessons.filter((l) => l[FIELD[view.kind]] === view.id)
  const at = (day: number, periodId: string) => visible.filter((l) => l.day === day && l.periodId === periodId)

  const now = zoneNow(props.now, timeZone)
  const today = now && days.includes(now.day) ? now.day : null
  const current = today === null ? null : rows.find((p) => minutesOf(p.start) <= now!.minute && now!.minute < minutesOf(p.end))?.id
  const listDay = tab !== null && days.includes(tab) ? tab : (today ?? days[0])
  const home: Spot = cursor && days.includes(cursor.day) && teaching.some((p) => p.id === cursor.periodId)
    ? cursor
    : { day: today ?? days[0], periodId: (current && teaching.some((p) => p.id === current) ? current : teaching[0]?.id) ?? "" }

  React.useEffect(() => {
    if (!focus) return
    const scope = root.current?.querySelector(`[data-slot=timetable-${from.current}]`)
    const cell = scope?.querySelector(`[data-cell="${focus.day}|${CSS.escape(focus.periodId)}"]`)
    const target =
      (focus.id && cell?.querySelector<HTMLElement>(`[data-lesson="${CSS.escape(focus.id)}"]`)) ||
      cell?.querySelector<HTMLElement>("button")
    ;(target || status.current)?.focus()
  }, [focus])

  const nameOf = (list: TimetableName[], key?: string) => list.find((n) => n.id === key)?.name
  const periodName = (key: string) => periods.find((p) => p.id === key)?.name ?? key
  const describe = (clash: TimetableClash) => {
    const other = lessons.find((l) => l.id === clash.lessonId)
    if (!other) return t.busyOther
    return { group: t.busyGroup, teacher: t.busyTeacher, room: t.busyRoom }[clash.kind]
      .replace("{subject}", other.subject)
      .replace("{day}", dayName(other.day, lang))
      .replace("{period}", periodName(other.periodId))
  }
  const movedText = (l: LessonDraft) =>
    t.moved.replace("{subject}", l.subject).replace("{day}", dayName(l.day, lang)).replace("{period}", periodName(l.periodId))

  /** A change made without the dialog: it says how it went, and offers to send it again. */
  async function apply(change: Change & { type: "update" }) {
    setNote({ text: t.saving })
    const result = await run(change)
    if (!result) return setNote({ text: t.stillSaving })
    if (result.ok) return setNote({ text: movedText(change.lesson) })
    const why = result.clashes?.length ? result.clashes.map(describe).join(" ") : (result.error ?? t.failed)
    setNote({ text: why, retry: change })
    // The lesson went back: follow it if the focus stayed where it was tried.
    if (root.current?.contains(document.activeElement) && document.activeElement?.getAttribute("data-lesson") === change.was.id) {
      setFocus({ day: change.was.day, periodId: change.was.periodId, id: change.was.id })
    }
  }

  function drop(spot: Spot) {
    const lesson = lessons.find((l) => l.id === moving)
    if (!lesson) return setMoving(null)
    const next = { ...lesson, ...spot }
    if (contentOf(next) === contentOf(lesson)) return cancelMove(lesson)
    if (busy.includes(lesson.id)) return setNote({ text: t.stillSaving })
    const clashes = findClashes(next, lessons, periods, lesson.id)
    if (clashes.length) return setNote({ text: `${t.clashTitle} ${clashes.map(describe).join(" ")}` })
    setMoving(null)
    setFocus({ ...spot, id: lesson.id })
    void apply({ type: "update", lesson: next, was: lesson })
  }

  function cancelMove(lesson: TimetableLesson) {
    setMoving(null)
    setNote({ text: t.cancelled })
    setFocus({ day: lesson.day, periodId: lesson.periodId, id: lesson.id })
  }

  const open = (lesson: TimetableLesson, removing?: boolean) => {
    setNote(null)
    setDialog({ lessonId: lesson.id, draft: lesson, removing })
  }
  const add = (spot: Spot) => {
    const draft: LessonDraft = { ...spot, subject: "", groupId: groups[0]?.id ?? "" }
    draft[FIELD[view.kind]] = view.id
    setNote(null)
    setDialog({ draft })
  }

  function onKeys(event: React.KeyboardEvent, spot: Spot, lesson?: TimetableLesson) {
    const d = days.indexOf(spot.day)
    const p = teaching.findIndex((row) => row.id === spot.periodId)
    const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight"
    const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft"
    const next =
      event.key === forward ? [d + 1, p]
      : event.key === back ? [d - 1, p]
      : event.key === "ArrowDown" ? [d, p + 1]
      : event.key === "ArrowUp" ? [d, p - 1]
      : event.key === "Home" ? [0, p]
      : event.key === "End" ? [days.length - 1, p]
      : null
    if (next) {
      event.preventDefault()
      const day = days[next[0]]
      const row = teaching[next[1]]
      if (day !== undefined && row) setFocus({ day, periodId: row.id })
      return
    }
    if (event.key === "Escape" && moving) {
      event.preventDefault()
      const held = lessons.find((l) => l.id === moving)
      return held ? cancelMove(held) : setMoving(null)
    }
    if (!lesson || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.code === "KeyM" && props.onUpdate) {
      event.preventDefault()
      setMoving(lesson.id)
      setNote({ text: t.moving.replace("{subject}", lesson.subject) })
    }
    if ((event.key === "Delete" || event.key === "Backspace") && props.onRemove) {
      event.preventDefault()
      open(lesson, true)
    }
  }

  const editable = Boolean(props.onPlace || props.onUpdate || props.onRemove)
  const card = (lesson: TimetableLesson) => (
    <>
      <span className="block truncate text-sm font-medium"><bdi>{lesson.subject}</bdi></span>
      <span className="block truncate text-xs text-muted-foreground">
        {[
          view.kind !== "group" && nameOf(groups, lesson.groupId),
          view.kind !== "teacher" && nameOf(teachers, lesson.teacherId),
          view.kind !== "room" && nameOf(rooms, lesson.roomId),
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </>
  )

  function cell(day: number, period: TimetablePeriod, where: "grid" | "list") {
    const spot = { day, periodId: period.id }
    const here = at(day, period.id)
    const roving = where === "grid" ? (home.day === day && home.periodId === period.id ? 0 : -1) : 0
    const focused = () => {
      from.current = where
      setCursor(spot)
    }
    return (
      <div data-cell={`${day}|${period.id}`} className="flex h-full min-w-0 flex-col gap-1">
        {here.map((lesson) => {
          const style = cn(
            "block w-full min-w-0 flex-1 rounded-md border bg-card px-2 py-1 text-start",
            here.length > 1 && "border-destructive",
            moving === lesson.id && "border-2 border-dashed border-primary",
            busy.includes(lesson.id) && "opacity-60"
          )
          return editable ? (
            <button
              key={lesson.id}
              type="button"
              data-lesson={lesson.id}
              tabIndex={roving}
              aria-busy={busy.includes(lesson.id) || undefined}
              className={cn(style, "min-h-11 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50")}
              onFocus={focused}
              onClick={() => (moving ? drop(spot) : open(lesson))}
              onKeyDown={(e) => onKeys(e, spot, lesson)}
            >
              {card(lesson)}
            </button>
          ) : (
            <div key={lesson.id} data-lesson={lesson.id} className={style}>
              {card(lesson)}
            </div>
          )
        })}
        {!here.length &&
          (props.onPlace || (moving && props.onUpdate) ? (
            <button
              type="button"
              data-add
              tabIndex={roving}
              aria-label={t.addAt.replace("{day}", dayName(day, lang)).replace("{period}", period.name)}
              className="flex min-h-11 w-full flex-1 items-center justify-center rounded-md border border-dashed border-transparent text-muted-foreground outline-none hover:border-border focus-visible:ring-3 focus-visible:ring-ring/50 max-md:border-border print:hidden"
              onFocus={focused}
              onClick={() => (moving ? drop(spot) : add(spot))}
              onKeyDown={(e) => onKeys(e, spot)}
            >
              <Plus aria-hidden className="size-4" />
            </button>
          ) : (
            <span className="flex min-h-11 items-center justify-center text-xs text-muted-foreground print:hidden">{t.free}</span>
          ))}
      </div>
    )
  }

  const hours = (p: TimetablePeriod) => (
    <span className="block text-xs font-normal whitespace-nowrap text-muted-foreground">
      <bdi>{clock(p.start, lang)}</bdi> – <bdi>{clock(p.end, lang)}</bdi>
    </span>
  )
  const viewName = nameOf(lists[view.kind], view.id)
  const change = (next: TimetableView) => {
    setPicked(next)
    setMoving(null)
    setNote(null)
    props.onViewChange?.(next)
  }

  return (
    <section ref={root} dir={dir} data-slot="timetable" aria-labelledby={`${id}-title`} className={cn("flex w-full flex-col gap-3 text-start", className)}>
      <style>{PRINT}</style>
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div id={`${id}-title`} className="text-lg font-semibold">
          {t.title}
          {viewName && <span className="hidden print:inline">{` · ${viewName}`}</span>}
        </div>
        <div className="flex flex-wrap items-end gap-2 print:hidden">
          <label className="grid gap-1 text-xs text-muted-foreground">
            {t.view}
            <NativeSelect value={view.kind} onChange={(e) => change({ kind: e.target.value as ViewKind, id: "" })}>
              {(["group", "teacher", "room"] as const)
                .filter((kind) => lists[kind].length)
                .map((kind) => (
                  <NativeSelectOption key={kind} value={kind}>{t[kind]}</NativeSelectOption>
                ))}
            </NativeSelect>
          </label>
          <label className="grid gap-1 text-xs text-muted-foreground">
            {t.which}
            <NativeSelect value={view.id} onChange={(e) => change({ kind: view.kind, id: e.target.value })}>
              {lists[view.kind].map((n) => (
                <NativeSelectOption key={n.id} value={n.id}>{n.name}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <Button type="button" variant="outline" onClick={() => window.print()}>
            <Printer /> {t.print}
          </Button>
        </div>
      </header>

      {!days.length && <div role="status" className="text-sm text-muted-foreground">{t.noDays}</div>}
      {editable && <div className="text-xs text-muted-foreground max-md:hidden print:hidden">{t.keys}</div>}
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div ref={status} tabIndex={-1} role="status" data-slot="timetable-status" className="text-sm outline-none">
          {note?.text}
        </div>
        {note?.retry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              // This button goes away, so the focus moves first.
              status.current?.focus()
              void apply(note.retry as Change & { type: "update" })
            }}
          >
            {t.retry}
          </Button>
        )}
      </div>

      <div data-slot="timetable-grid" className="hidden overflow-x-auto md:block print:block print:overflow-visible">
        <table className="w-full min-w-[40rem] table-fixed border-collapse print:min-w-0">
          <thead>
            <tr>
              <th scope="col" className="w-28 border p-2 text-start text-xs font-medium">{t.period}</th>
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  data-today={day === today || undefined}
                  aria-current={day === today ? "date" : undefined}
                  className={cn("border p-2 text-sm font-medium", day === today && "bg-primary text-primary-foreground")}
                >
                  {dayName(day, lang)}
                  {day === today && <span className="sr-only">{` (${t.today})`}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((period) => (
              <tr key={period.id} data-now={period.id === current || undefined} className="break-inside-avoid">
                <th scope="row" className={cn("border p-2 text-start align-top text-sm font-medium", period.id === current && "border-s-4 border-s-primary")}>
                  {period.name}
                  {period.id === current && <span className="ms-1 text-xs text-primary print:hidden">{t.now}</span>}
                  {hours(period)}
                </th>
                {period.isBreak ? (
                  <td colSpan={days.length} className="border bg-muted p-1 text-center text-xs text-muted-foreground">
                    {period.name}
                  </td>
                ) : (
                  days.map((day) => (
                    <td key={day} className={cn("h-px border p-1 align-top", day === today && "bg-muted/60")}>
                      {cell(day, period, "grid")}
                    </td>
                  ))
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div data-slot="timetable-list" className="flex flex-col gap-2 md:hidden print:hidden">
        <div role="group" aria-label={t.day} className="flex gap-1">
          {days.map((day) => (
            <button
              key={day}
              type="button"
              aria-pressed={day === listDay}
              data-today={day === today || undefined}
              className={cn(
                "min-h-11 min-w-0 flex-1 truncate rounded-md border px-1 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                day === listDay ? "bg-primary text-primary-foreground" : day === today && "border-primary"
              )}
              onClick={() => setTab(day)}
            >
              {dayName(day, lang, lang === "ar" ? "long" : "short")}
              {day === today && <span className="sr-only">{` (${t.today})`}</span>}
            </button>
          ))}
        </div>
        {days.length > 0 &&
          rows.map((period) => (
            <div key={period.id} data-now={(listDay === today && period.id === current) || undefined} className={cn("flex gap-2 rounded-lg border p-2", listDay === today && period.id === current && "border-s-4 border-s-primary")}>
              <div className="w-24 shrink-0 text-sm font-medium">
                {period.name}
                {listDay === today && period.id === current && <span className="ms-1 text-xs text-primary">{t.now}</span>}
                {hours(period)}
              </div>
              <div className="min-w-0 flex-1">
                {period.isBreak ? <div className="h-full rounded-md bg-muted" /> : cell(listDay, period, "list")}
              </div>
            </div>
          ))}
      </div>

      {dialog && (
        <LessonDialog
          target={dialog}
          lesson={lessons.find((l) => l.id === dialog.lessonId)}
          lessons={lessons}
          periods={rows}
          days={days}
          groups={groups}
          teachers={teachers}
          rooms={rooms}
          canSave={Boolean(dialog.lessonId ? props.onUpdate : props.onPlace)}
          canRemove={Boolean(props.onRemove)}
          busy={!!dialog.lessonId && busy.includes(dialog.lessonId)}
          timeZone={timeZone}
          lang={lang}
          dir={dir}
          t={t}
          describe={describe}
          run={run}
          tried={tried}
          onDone={(spot, message) => {
            setDialog(null)
            setNote(message ? { text: message } : null)
            setFocus({ day: spot.day, periodId: spot.periodId })
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  )
}
