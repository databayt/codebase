"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

import type { AttendanceStrings } from "./dictionary"
import {
  dayDate,
  formatDay,
  monthOf,
  rate,
  STATUSES,
  tallyOf,
  type AttendancePerson,
  type AttendanceStatus,
  type HistoryDay,
  type HistoryRequest,
  type HistoryResult,
} from "./logic"

export const TONE: Record<AttendanceStatus, string> = {
  present: "bg-primary text-primary-foreground",
  absent: "bg-destructive/15 text-destructive",
  late: "border border-dashed border-foreground/60 bg-muted text-foreground",
  excused: "bg-secondary text-secondary-foreground",
}

type Props = {
  person: AttendancePerson
  groupId: string
  day: string
  weekStart: number
  lang: string
  dir: "ltr" | "rtl"
  t: AttendanceStrings
  loadHistory: (request: HistoryRequest) => Promise<HistoryResult>
  onClose: () => void
}

export function HistoryDialog({ person, groupId, day, weekStart, lang, dir, t, loadHistory, onClose }: Props) {
  const [offset, setOffset] = React.useState(0)
  const [attempt, setAttempt] = React.useState(0)
  const [answer, setAnswer] = React.useState<{ for: string; days?: HistoryDay[]; error?: string } | null>(null)
  const title = React.useRef<HTMLDivElement>(null)
  const load = React.useRef(loadHistory)
  React.useEffect(() => {
    load.current = loadHistory
  })

  const { from, to } = monthOf(day, offset)
  const wanted = `${from} ${attempt}`
  React.useEffect(() => {
    let current = true
    const request = { groupId, personId: person.id, from, to }
    void Promise.resolve()
      .then(() => load.current(request))
      .catch((): HistoryResult => ({ ok: false }))
      .then((result) => {
        if (!current) return
        setAnswer(result.ok ? { for: wanted, days: result.days } : { for: wanted, error: result.error ?? t.loadFailed })
      })
    return () => {
      current = false
    }
  }, [groupId, person.id, from, to, wanted, t.loadFailed])

  const shown = answer?.for === wanted ? answer : null
  const days = (shown?.days ?? []).filter((d) => d.day >= from && d.day <= to)
  const byDay = new Map(days.map((d) => [d.day, d.status]))
  const tally = tallyOf([...byDay.values()])
  const percent = rate(tally)
  const lead = (dayDate(from).getUTCDay() - weekStart + 7) % 7
  const length = dayDate(to).getUTCDate()
  const weekdayName = (i: number) =>
    // 2023-01-01 was a Sunday.
    formatDay(`2023-01-0${1 + ((weekStart + i) % 7)}`, lang, { weekday: "narrow" })

  return (
    <Dialog open onOpenChange={(open: boolean) => !open && onClose()}>
      <DialogContent dir={dir} showCloseButton={false} className="flex max-h-[90dvh] flex-col gap-3 overflow-y-auto p-4 text-start">
        <DialogTitle className="m-0 text-base leading-snug font-semibold">
          <bdi>{person.name}</bdi>
        </DialogTitle>
        <DialogDescription className="m-0 text-xs">{t.rateNote}</DialogDescription>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label={t.previous} onClick={() => setOffset(offset - 1)}>
            <ChevronLeft className="rtl:rotate-180" />
          </Button>
          <div ref={title} tabIndex={-1} role="status" className="flex-1 text-center text-sm font-medium outline-none">
            {formatDay(from, lang, { month: "long", year: "numeric" })}
          </div>
          <Button type="button" variant="outline" size="icon" aria-label={t.next} onClick={() => setOffset(offset + 1)}>
            <ChevronRight className="rtl:rotate-180" />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={`w${i}`} aria-hidden className="text-muted-foreground">
              {weekdayName(i)}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length }, (_, i) => {
            const date = `${from.slice(0, 8)}${String(i + 1).padStart(2, "0")}`
            const status = byDay.get(date)
            const label = formatDay(date, lang, { day: "numeric" })
            return (
              <span
                key={date}
                data-day={date}
                data-status={status}
                title={status && t[status]}
                className={cn("flex h-10 flex-col items-center justify-center rounded-md leading-none", status && TONE[status])}
              >
                <span aria-hidden={!!status}>{label}</span>
                {status && (
                  <>
                    <span aria-hidden className="max-w-full truncate text-[0.55rem]">
                      {t[status]}
                    </span>
                    <span className="sr-only">{`${label}: ${t[status]}`}</span>
                  </>
                )}
              </span>
            )
          })}
        </div>
        {!shown && <div role="status" className="text-sm text-muted-foreground">{t.loading}</div>}
        {shown?.error && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <div role="alert" className="text-destructive">{shown.error}</div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                // This button goes away, so the focus moves first.
                title.current?.focus()
                setAttempt(attempt + 1)
              }}
            >
              {t.retry}
            </Button>
          </div>
        )}
        {shown?.days && (
          <div className="grid gap-1 text-sm">
            <strong>{percent === null ? t.noRate : t.rate.replace("{rate}", percent.toLocaleString(lang === "ar" ? "ar-u-nu-arab" : "en"))}</strong>
            <span className="flex flex-wrap gap-x-3 text-muted-foreground">
              {STATUSES.map((s) => (
                <span key={s}>{`${t[s]}: ${tally[s].toLocaleString(lang === "ar" ? "ar-u-nu-arab" : "en")}`}</span>
              ))}
            </span>
          </div>
        )}
        <Button type="button" variant="outline" className="self-end" onClick={onClose}>
          {t.close}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
