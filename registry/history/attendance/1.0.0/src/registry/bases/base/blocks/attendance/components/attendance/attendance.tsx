"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { attendanceDictionary, type AttendanceLang, type AttendanceStrings } from "./dictionary"
import { HistoryDialog, TONE } from "./history"
import {
  fold,
  formatDay,
  STATUSES,
  tallyOf,
  type AttendancePerson,
  type AttendanceStatus,
  type HistoryRequest,
  type HistoryResult,
} from "./logic"
import { createSheet, type SheetOptions } from "./store"

export type AttendanceProps = SheetOptions & {
  /** Without it there is no history button. */
  loadHistory?: (request: HistoryRequest) => Promise<HistoryResult>
  /** First day of the week in the history calendar, 0 for Sunday. */
  weekStart?: number
  lang?: AttendanceLang
  strings?: Partial<AttendanceStrings>
  className?: string
}

const SHORTCUTS: Record<string, AttendanceStatus> = {
  KeyP: "present",
  KeyA: "absent",
  KeyL: "late",
  KeyE: "excused",
  Digit1: "present",
  Digit2: "absent",
  Digit3: "late",
  Digit4: "excused",
}

/** Marking one group for one day or session. A new group or day is a new sheet. */
export function Attendance(props: AttendanceProps) {
  return <Sheet key={JSON.stringify([props.groupId, props.day, props.session ?? ""])} {...props} />
}

function Sheet(props: AttendanceProps) {
  const { people, day, loadHistory, weekStart = 0, className } = props
  const params = useParams<{ lang?: string }>()
  const lang: AttendanceLang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const dir = lang === "ar" ? "rtl" : "ltr"
  const t = { ...attendanceDictionary[lang], ...props.strings }

  const [sheet] = React.useState(() => createSheet(props))
  const state = React.useSyncExternalStore(sheet.subscribe, sheet.snapshot, sheet.initial)
  React.useLayoutEffect(() => {
    sheet.use(props)
  })
  const sig = JSON.stringify([props.records, props.version])
  React.useLayoutEffect(() => {
    sheet.adopt(props.records, props.version)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, sheet])

  React.useEffect(() => {
    sheet.enter()
    const hidden = () => document.visibilityState === "hidden" && sheet.flush()
    const leave = (event: BeforeUnloadEvent) => {
      if (sheet.snapshot().unstored) event.preventDefault()
    }
    document.addEventListener("visibilitychange", hidden)
    window.addEventListener("pagehide", sheet.flush)
    window.addEventListener("beforeunload", leave)
    return () => {
      document.removeEventListener("visibilitychange", hidden)
      window.removeEventListener("pagehide", sheet.flush)
      window.removeEventListener("beforeunload", leave)
      sheet.leave()
    }
  }, [sheet])

  const [query, setQuery] = React.useState("")
  const [opened, setOpened] = React.useState<string | null>(null)
  const [focus, setFocus] = React.useState<{ id: string } | null>(null)
  const list = React.useRef<HTMLUListElement>(null)
  const id = React.useId()

  const row = (person: string) => list.current?.querySelector<HTMLElement>(`[data-person="${CSS.escape(person)}"]`)
  React.useEffect(() => {
    if (!focus) return
    const target = row(focus.id)
    const field = target?.querySelector<HTMLElement>("[aria-invalid=true]")
    ;(field ?? target?.querySelector<HTMLElement>("input:checked") ?? target?.querySelector<HTMLElement>("input"))?.focus()
  }, [focus])

  const number = (n: number) => n.toLocaleString(lang === "ar" ? "ar-u-nu-arab" : "en")
  const needle = fold(query)
  const visible = people.filter((p) => !needle || fold(`${p.name} ${p.code ?? ""}`).includes(needle))
  const shownStatus = (person: string) => state.drafts[person]?.status ?? state.server[person]?.status
  const marked = people.map((p) => shownStatus(p.id)).filter((s): s is AttendanceStatus => !!s)
  const tally = tallyOf(marked)
  const waiting = people.filter((p) => sheet.dirty(p.id) || state.pending?.request.marks.some((m) => m.personId === p.id)).length
  const open = people.length - marked.length
  const history = people.find((p) => p.id === opened)

  const { note } = state
  const message = state.saving
    ? t.saving
    : note && note.type !== "failed"
      ? { saved: t.saved, nothing: t.nothing, conflicts: t.conflicts, allMarked: t.allMarked }[note.type]
      : ""

  function save() {
    const stop = sheet.save()
    if (!stop) return
    setQuery("")
    setFocus({ id: stop })
  }

  function onKeys(event: React.KeyboardEvent, person: AttendancePerson) {
    const status = SHORTCUTS[event.code]
    const target = event.target as HTMLInputElement
    if (event.altKey || event.ctrlKey || event.metaKey || target.type !== "radio") return
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault()
      return sheet.put(person.id, null)
    }
    if (!status) return
    event.preventDefault()
    // A held key repeats, and would mark the whole list.
    if (event.repeat) return
    sheet.put(person.id, { status })
    const next = visible[visible.findIndex((p) => p.id === person.id) + 1]
    setFocus({ id: next?.id ?? person.id })
  }

  return (
    <section dir={dir} data-slot="attendance" aria-labelledby={`${id}-title`} className={cn("flex w-full flex-col gap-3 text-start", className)}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4">
        <div id={`${id}-title`} className="text-lg font-semibold">{t.title}</div>
        <div data-slot="attendance-day" className="text-sm text-muted-foreground">
          {formatDay(day, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {props.session ? ` · ${props.session}` : ""}
        </div>
      </header>

      <div role="group" className="grid grid-cols-5 gap-1 text-center">
        {([...STATUSES, "unmarked"] as const).map((key) => (
          <div key={key} data-count={key} className="rounded-lg border bg-card px-1 py-1.5">
            <b className="block text-base tabular-nums">{number(key === "unmarked" ? open : tally[key])}</b>
            <span className="block text-xs text-muted-foreground">{t[key]}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t.search}
            placeholder={t.search}
            className="h-11 ps-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Button type="button" variant="outline" className="h-11" onClick={() => sheet.markRest("present")}>
          {t.markRest.replace("{n}", number(open))}
        </Button>
      </div>
      <div className="text-xs text-muted-foreground max-sm:hidden">{t.keys}</div>

      {!visible.length && <div role="status" className="py-6 text-center text-sm text-muted-foreground">{people.length ? t.noMatch : t.empty}</div>}
      <ul ref={list} className="m-0 list-none divide-y rounded-xl border bg-card p-0">
        {visible.map((person, index) => {
          const draft = state.drafts[person.id]
          const server = state.server[person.id]
          const status = shownStatus(person.id)
          const clash = sheet.conflicted(person.id)
          const nameId = `${id}-n${index}`
          return (
            <li key={person.id} data-person={person.id} className="m-0 flex flex-col gap-2 p-3" onKeyDown={(e) => onKeys(e, person)}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="flex min-w-0 flex-1 basis-40 flex-wrap items-baseline gap-x-2">
                  <span id={nameId} className="truncate text-sm font-medium">
                    <bdi>{person.name}</bdi>
                  </span>
                  {person.code && <span className="text-xs text-muted-foreground"><bdi>{person.code}</bdi></span>}
                  {sheet.dirty(person.id) && (
                    <button
                      type="button"
                      className="min-h-6 rounded px-1 text-xs underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => {
                        setFocus({ id: person.id })
                        sheet.put(person.id, null)
                      }}
                    >
                      {t.undo}
                    </button>
                  )}
                  {loadHistory && (
                    <button
                      type="button"
                      className="ms-auto min-h-6 rounded px-1 text-xs text-muted-foreground underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => setOpened(person.id)}
                    >
                      {t.history}
                    </button>
                  )}
                </div>
                <div role="radiogroup" aria-labelledby={nameId} className="grid w-full grid-cols-4 gap-1 sm:w-80">
                  {STATUSES.map((s) => (
                    <label
                      key={s}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-1 text-center text-xs font-medium has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                        status === s ? TONE[s] : "text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        name={`${id}-${person.id}`}
                        value={s}
                        checked={status === s}
                        onChange={() => sheet.put(person.id, { status: s })}
                      />
                      {t[s]}
                    </label>
                  ))}
                </div>
              </div>
              {status && status !== "present" && (
                <div className="flex flex-wrap gap-2">
                  <Input
                    aria-label={t.reason}
                    placeholder={t.reason}
                    dir="auto"
                    maxLength={200}
                    className="min-w-0 flex-1 basis-40"
                    value={draft?.reason ?? server?.reason ?? ""}
                    onChange={(e) => sheet.put(person.id, { reason: e.target.value })}
                  />
                  {status === "late" && (
                    <Input
                      aria-label={t.minutes}
                      placeholder={t.minutes}
                      inputMode="numeric"
                      maxLength={6}
                      className="w-32"
                      aria-invalid={sheet.minutesProblem(person.id)}
                      value={draft?.minutes ?? server?.minutes?.toString() ?? ""}
                      onChange={(e) => sheet.put(person.id, { minutes: e.target.value })}
                    />
                  )}
                  {sheet.minutesProblem(person.id) && <div className="basis-full text-xs text-destructive">{t.badMinutes}</div>}
                </div>
              )}
              {clash && (
                <div data-slot="attendance-conflict" className="flex flex-wrap items-center gap-2 rounded-md border border-destructive/40 p-2 text-sm">
                  <span className="flex-1 basis-40">
                    {server
                      ? t.theirs.replace("{mark}", [t[server.status], server.reason].filter(Boolean).join(" · "))
                      : t.theirsNone}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={() => { setFocus({ id: person.id }); sheet.keepMine(person.id) }}>
                    {t.keepMine}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => { setFocus({ id: person.id }); sheet.put(person.id, null) }}>
                    {t.useTheirs}
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <footer className="sticky bottom-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-t bg-background py-2">
        <div data-slot="attendance-status" role="status" className="min-w-0 flex-1 basis-40 text-sm">
          {message} {waiting > 0 && <span className="text-muted-foreground">{t.waiting.replace("{n}", number(waiting))}</span>}
        </div>
        {note?.type === "failed" && !state.saving && (
          <>
            <div role="alert" className="text-sm text-destructive">{note.error ?? t.failed}</div>
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={(e) => {
                // This button goes away, so the focus moves first.
                e.currentTarget.parentElement?.querySelector<HTMLElement>("[data-slot=attendance-save]")?.focus()
                save()
              }}
            >
              {t.retry}
            </Button>
          </>
        )}
        {state.unstored && <div className="basis-full text-xs text-destructive">{t.unstored}</div>}
        <Button type="button" data-slot="attendance-save" aria-disabled={state.saving} className="h-11 min-w-28 aria-disabled:opacity-60" onClick={save}>
          {state.saving ? t.saving : t.save}
        </Button>
      </footer>

      {history && loadHistory && (
        <HistoryDialog
          person={history}
          groupId={props.groupId}
          day={day}
          weekStart={weekStart}
          lang={lang}
          dir={dir}
          t={t}
          loadHistory={loadHistory}
          onClose={() => setOpened(null)}
        />
      )}
    </section>
  )
}
