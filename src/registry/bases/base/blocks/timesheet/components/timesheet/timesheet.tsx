"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { MessageSquare, MessageSquareText } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import { TIMESHEET_DICTIONARY, type TimesheetLang, type TimesheetStrings } from "./dictionary"
import { digits, formatDay, formatTime, weekDays } from "./time"
import { TimesheetTimer, type TimerProps } from "./timesheet-timer"
import type { Sheet, TimesheetTask } from "./types"
import { cell, cellKey, changed, locked, unsaved, useTimesheet, type TimesheetActions } from "./use-timesheet"

export type TimesheetProps = TimesheetActions &
  TimerProps & {
    /** One person's week, from the app. */
    sheet: Sheet
    tasks: TimesheetTask[]
    /** Task ids that had a row last week. */
    lastWeekTasks?: string[]
    /** Most minutes a day should hold. Going over warns; the server decides. */
    dailyMax?: number
    /** Anything the app wants said about a day, such as hours that overlap. */
    warnings?: { day: string; message: string }[]
    lang?: TimesheetLang
    strings?: Partial<TimesheetStrings>
    className?: string
  }

const dayOf = (key: string) => key.slice(key.lastIndexOf("|") + 1)

export function Timesheet(props: TimesheetProps) {
  const { sheet, tasks, lastWeekTasks, dailyMax, warnings = [], className } = props
  const params = useParams<{ lang?: string }>()
  const lang: TimesheetLang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...TIMESHEET_DICTIONARY[lang], ...props.strings }
  const days = weekDays(sheet.weekStart)
  const sheetState = useTimesheet(sheet, days, lang, props)
  const { week, edit } = sheetState
  const readOnly = locked(week)
  const clash = week.message?.type === "changed" ? week.message.cells : []

  const [day, setDay] = React.useState(0)
  const [noteAt, setNoteAt] = React.useState<string | null>(null)
  const [choice, setChoice] = React.useState("")
  const [hint, setHint] = React.useState("")
  // The version that was on screen at the first press: other hours need asking again.
  const [asked, setAsked] = React.useState<number | null>(null)
  const confirming = asked === week.base.version
  const [focusOn, setFocusOn] = React.useState<{ selector: string } | null>(null)
  const root = React.useRef<HTMLDivElement>(null)

  const focus = (selector: string) => setFocusOn({ selector })
  React.useEffect(() => {
    if (focusOn) root.current?.querySelector<HTMLElement>(focusOn.selector)?.focus()
  }, [focusOn])

  // What was open belongs to the week it was opened on.
  const [shownWeek, setShownWeek] = React.useState(sheet.weekStart)
  if (shownWeek !== sheet.weekStart) {
    setShownWeek(sheet.weekStart)
    setNoteAt(null)
    setHint("")
    setAsked(null)
  }

  const typedIn = Object.keys(week.edits).filter((key) => changed(week, key)).map((key) => key.slice(0, key.lastIndexOf("|")))
  const rowIds = [...new Set([...week.base.entries.map((e) => e.taskId), ...week.added, ...typedIn])]
  const rows = rowIds.map((id) => tasks.find((task) => task.id === id) ?? { id, project: t.unknownTask, task: undefined })
  const label = (task: TimesheetTask) => [task.project, task.task].filter(Boolean).join(" · ")
  const unused = tasks.filter((task) => !rowIds.includes(task.id))
  const sum = (keys: string[]) => keys.reduce((total, key) => total + (cell(week, key).minutes ?? 0), 0)
  const dayTotals = days.map((d) => sum(rows.map((row) => cellKey(row.id, d))))
  const bad = rows.flatMap((row) => days.map((d) => cellKey(row.id, d))).filter((key) => cell(week, key).minutes === null)

  const stopped = () => {
    if (!bad.length) return false
    setDay(days.indexOf(dayOf(bad[0])))
    setHint(t.invalid)
    focus(`[data-cell="${CSS.escape(bad[0])}"]`)
    return true
  }

  function keys(event: React.KeyboardEvent<HTMLInputElement>, r: number, d: number) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const { selectionStart, selectionEnd, value } = event.currentTarget
    const [atStart, atEnd] = [selectionStart === 0, selectionEnd === value.length]
    let [row, col] = [r, d]
    if (event.key === "ArrowUp" || (event.key === "Enter" && event.shiftKey)) row -= 1
    else if (event.key === "ArrowDown" || event.key === "Enter") row += 1
    else if (event.key === "ArrowLeft" && atStart) col += lang === "ar" ? 1 : -1
    else if (event.key === "ArrowRight" && atEnd) col += lang === "ar" ? -1 : 1
    else return
    if (!rows[row] || !days[col]) return
    event.preventDefault()
    focus(`[data-cell="${CSS.escape(cellKey(rows[row].id, days[col]))}"]`)
  }

  function field(row: TimesheetTask, r: number, d: number) {
    const key = cellKey(row.id, days[d])
    const now = cell(week, key)
    const shown = now.text ?? (now.minutes ? formatTime(now.minutes, lang) : "")
    const name = `${label(row)}, ${formatDay(days[d], lang, { weekday: "long", day: "numeric", month: "long" })}`
    return (
      <div className="flex items-center justify-center gap-0.5">
        <input
          data-cell={key} inputMode="decimal" dir="ltr" maxLength={8} autoComplete="off" readOnly={readOnly}
          value={shown} aria-label={`${t.hoursFor}: ${name}`} aria-invalid={now.minutes === null}
          title={now.minutes === null ? t.invalid : undefined}
          className={cn(
            "border-input bg-background h-11 w-14 min-w-0 rounded-md border text-center text-sm tabular-nums",
            "focus-visible:ring-ring outline-none focus-visible:ring-2 read-only:bg-muted",
            changed(week, key) && !readOnly && "border-primary",
            (now.minutes === null || clash.includes(key)) && "border-destructive ring-destructive ring-1"
          )}
          onChange={(event) => {
            setHint("")
            edit(key, { text: event.target.value })
          }}
          onBlur={() => week.edits[key] && edit(key, null)}
          onKeyDown={(event) => keys(event, r, d)}
        />
        <button
          type="button" data-note={key} aria-label={`${now.note || readOnly ? t.noteFor : t.addNote}: ${name}`}
          aria-expanded={noteAt === key}
          className={cn(
            "focus-visible:ring-ring flex h-11 w-6 shrink-0 items-center justify-center rounded outline-none focus-visible:ring-2 max-md:w-11",
            now.note ? "text-primary" : "text-muted-foreground"
          )}
          onClick={() => {
            setNoteAt(noteAt === key ? null : key)
            if (noteAt !== key) focus("[data-slot=timesheet-note] textarea")
          }}
        >
          {now.note ? <MessageSquareText className="size-4" /> : <MessageSquare className="size-4" />}
        </button>
      </div>
    )
  }

  const dayWarnings = (d: number) => [
    ...(dailyMax !== undefined && dayTotals[d] > dailyMax ? [`${t.overMax} ${formatTime(dailyMax, lang)}`] : []),
    ...warnings.filter((w) => w.day === days[d]).map((w) => w.message),
  ]
  const message = week.message
  const only = (i: number) => (day === i ? "" : "max-md:hidden")
  const said =
    hint ||
    (week.busy === "save" ? t.saving : week.busy === "submit" ? t.submitting : "") ||
    (message && message.type !== "failed" && message.type !== "changed" && !(message.type === "saved" && unsaved(week)) ? t[message.type] : "") ||
    (unsaved(week) && !readOnly ? t.unsavedNote : "")
  const noteRow = noteAt ? rows.find((row) => noteAt.startsWith(`${row.id}|`)) : null
  const noteDay = dayOf(noteAt ?? "")

  return (
    <div
      ref={root} data-slot="timesheet" dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("bg-card text-card-foreground flex w-full max-w-5xl flex-col gap-3 rounded-xl border p-3 sm:p-4", className)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-lg font-semibold">{t.title}</div>
          <div className="text-muted-foreground text-sm">{[days[0], days[6]].map((d) => formatDay(d ?? "", lang, { day: "numeric", month: "short" })).join(" – ")}</div>
        </div>
        <span data-slot="timesheet-status" tabIndex={-1} className="bg-muted rounded-full px-3 py-1 text-sm font-medium">
          {t.status[week.base.status]}
        </span>
      </div>

      {week.base.status === "returned" && week.base.reason && (
        <p data-slot="timesheet-reason" className="border-destructive m-0 rounded-md border p-3 text-sm break-words">
          <strong>{t.returnedBecause}: </strong><bdi>{week.base.reason}</bdi>
        </p>
      )}
      {readOnly && <p className="text-muted-foreground m-0 text-sm">{week.base.status === "approved" ? t.lockedApproved : t.lockedSubmitted}</p>}

      <TimesheetTimer {...props} tasks={tasks} lang={lang} t={t} onSheet={(result) => sheetState.adopt(result.sheet)} />

      {!rows.length && <p className="text-muted-foreground m-0 text-sm">{t.noRows}</p>}

      {rows.length > 0 && (
        <>
          <div className="grid grid-cols-7 gap-1 md:hidden">
            {days.map((d, i) => (
              <button
                key={d} type="button" aria-pressed={day === i}
                aria-label={`${formatDay(d, lang, { weekday: "long" })}, ${formatTime(dayTotals[i], lang)}`}
                className={cn(
                  "focus-visible:ring-ring flex h-14 min-w-0 flex-col items-center justify-center rounded-md border",
                  "text-xs outline-none focus-visible:ring-2",
                  day === i && "bg-primary text-primary-foreground",
                  dayWarnings(i).length && "border-destructive"
                )}
                onClick={() => setDay(i)}
              >
                <span>{formatDay(d, lang, { weekday: lang === "ar" ? "narrow" : "short" })}</span>
                <bdi className="tabular-nums">{formatTime(dayTotals[i], lang)}</bdi>
              </button>
            ))}
          </div>
          <div data-slot="timesheet-grid" className="overflow-x-auto">
            <table className="m-0 w-full border-collapse text-sm">
              <thead className="max-md:sr-only">
                <tr className="border-b">
                  <th scope="col" className="p-1 text-start font-medium">{t.task}</th>
                  {days.map((d, i) => (
                    <th key={d} scope="col" className={cn("p-1 text-center font-medium", only(i))}>
                      <span className="block">{formatDay(d, lang, { weekday: lang === "ar" ? "long" : "short" })}</span>
                      <span className="text-muted-foreground block text-xs">{formatDay(d, lang, { day: "numeric" })}</span>
                    </th>
                  ))}
                  <th scope="col" className="p-1 text-end font-medium">{t.total}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, r) => (
                  <tr key={row.id} data-row={row.id} className="border-b">
                    <th scope="row" className="w-40 py-1 pe-1 text-start font-normal">
                      <bdi className="block font-medium break-words">{row.project}</bdi>
                      {row.task && <bdi className="text-muted-foreground block text-xs break-words">{row.task}</bdi>}
                    </th>
                    {days.map((d, i) => (
                      <td key={d} className={cn("p-0.5", only(i))}>{field(row, r, i)}</td>
                    ))}
                    <td data-row-total className="p-1 text-end font-semibold tabular-nums">
                      <bdi>{formatTime(sum(days.map((d) => cellKey(row.id, d))), lang)}</bdi>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="p-1 text-start font-medium">{t.dayTotal}</th>
                  {days.map((d, i) => (
                    <td
                      key={d} data-day-total={d}
                      className={cn("p-1 text-center font-semibold tabular-nums", only(i), dayWarnings(i).length && "text-destructive")}
                    >
                      <bdi>{formatTime(dayTotals[i], lang)}</bdi>
                    </td>
                  ))}
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {noteAt && noteRow && days.includes(noteDay) && (
        <div data-slot="timesheet-note" className="flex flex-col gap-2 rounded-md border p-3">
          <label className="text-sm font-medium" htmlFor={`note-${noteAt}`}>
            {t.noteFor}: <bdi>{label(noteRow)}</bdi> ({formatDay(noteDay, lang, { weekday: "long" })})
          </label>
          <Textarea
            id={`note-${noteAt}`} maxLength={500} readOnly={readOnly} value={cell(week, noteAt).note}
            onChange={(event) => edit(noteAt, { note: event.target.value })}
          />
        </div>
      )}

      {days.map((d, i) =>
        dayWarnings(i).map((text, n) => (
          <p key={`${d}-${n}`} data-slot="timesheet-warning" className="text-destructive m-0 text-sm">
            {formatDay(d, lang, { weekday: "long" })}: <bdi>{text}</bdi>
          </p>
        ))
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">{t.format}</span>
        <span className="text-sm font-semibold" data-slot="timesheet-total">
          {t.weekTotal}: <bdi className="tabular-nums">{formatTime(dayTotals.reduce((a, b) => a + b, 0), lang)}</bdi>
        </span>
      </div>

      {!readOnly && (
        <div data-slot="timesheet-add" className="flex flex-wrap gap-2">
          <select
            aria-label={t.addLabel}
            className="border-input bg-background h-11 min-w-0 flex-1 rounded-md border px-2 text-sm max-sm:basis-full" value={choice}
            onChange={(event) => setChoice(event.target.value)}
          >
            <option value="">{t.choose}</option>
            {unused.map((task) => (
              <option key={task.id} value={task.id}>{label(task)}</option>
            ))}
          </select>
          <Button
            type="button" variant="outline" className="h-11"
            onClick={() => {
              const found = unused.find((task) => task.id === choice)
              setHint(found ? "" : unused.length ? t.pickFirst : t.allAdded)
              if (found) sheetState.addRows([found.id])
              setChoice("")
            }}
          >
            {t.add}
          </Button>
          {lastWeekTasks && (
            <Button
              type="button" variant="outline" className="h-11"
              onClick={() => {
                // Rows only, never hours; a task that no longer exists is left behind.
                const more = unused.filter((task) => lastWeekTasks.includes(task.id)).map((task) => task.id)
                setHint(more.length ? "" : t.copyNothing)
                sheetState.addRows(more)
              }}
            >
              {t.copy}
            </Button>
          )}
        </div>
      )}

      {message?.type === "changed" && (!readOnly || message.cells.length > 0) && (
        <div role="alert" data-slot="timesheet-clash" className="border-destructive rounded-md border p-3 text-sm">
          <div>{readOnly ? t.lockedTyping : t.changed}</div>
          {message.cells.map((key) => {
            const theirs = week.base.entries.find((e) => cellKey(e.taskId, e.day) === key)
            const row = rows.find((item) => key.startsWith(`${item.id}|`))
            return (
              <div key={key}>
                <bdi>{row ? label(row) : t.unknownTask}</bdi>, {formatDay(dayOf(key), lang, { weekday: "long" })}.{" "}
                {t.theirs}: <bdi>{formatTime(theirs?.minutes ?? 0, lang)}</bdi> <bdi>{theirs?.note}</bdi>
              </div>
            )
          })}
        </div>
      )}

      {message?.type === "failed" && (
        <p role="alert" className="text-destructive m-0 text-sm">
          <bdi>{message.error || t.failed}</bdi>
        </p>
      )}
      {sheetState.failedElsewhere.map((at) => (
        <p role="alert" key={at} className="text-destructive m-0 text-sm">
          {t.failedWeek} {digits(formatDay(at, lang, { day: "numeric", month: "long" }), lang)}
        </p>
      ))}
      <p role="status" data-slot="timesheet-message" className="text-muted-foreground m-0 text-sm empty:hidden">{said}</p>

      {!readOnly && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button" variant="outline" className="h-11" data-slot="timesheet-save" aria-disabled={!!week.busy}
            onClick={() => {
              setHint("")
              setAsked(null)
              if (!stopped()) sheetState.save()
            }}
          >
            {week.busy === "save" ? t.saving : t.save}
          </Button>
          <Button
            type="button" className="h-11" data-slot="timesheet-submit" aria-disabled={!!week.busy}
            onBlur={() => setAsked(null)} onKeyDown={(event) => event.repeat && event.preventDefault()}
            onClick={(event) => {
              // The second half of a double click is not a second decision.
              if (event.detail > 1) return
              setHint("")
              if (stopped() || !sheetState.canSubmit()) return
              setAsked(confirming ? null : week.base.version)
              if (!confirming) return
              sheetState.submit()
              focus("[data-slot=timesheet-status]")
            }}
          >
            {week.busy === "submit" ? t.submitting : confirming ? t.confirmSubmit : t.submit}
          </Button>
        </div>
      )}
    </div>
  )
}
