"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

import type { BookingLang, BookingStrings } from "./dictionary"
import { addDays, addMonths, formatDay, monthWeeks, weekday, type CalendarDay } from "./time"

type Props = {
  lang: BookingLang
  t: BookingStrings
  value: CalendarDay | null
  first: CalendarDay
  last: CalendarDay
  weekStart: number
  isOpen: (day: CalendarDay) => boolean
  onPick: (day: CalendarDay) => void
}

/** One month of days. A single day is in the tab order and the arrow keys move it. */
export function DayPicker({ lang, t, value, first, last, weekStart, isOpen, onPick }: Props) {
  const rtl = lang === "ar"
  const clamp = (day: CalendarDay) => (day < first ? first : day > last ? last : day)
  const [at, setAt] = React.useState(value ?? first)
  const cursor = clamp(at)
  const weeks = monthWeeks(cursor, weekStart)
  const grid = React.useRef<HTMLDivElement>(null)
  const follow = React.useRef(false)

  React.useEffect(() => {
    if (!follow.current) return
    follow.current = false
    grid.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus()
  }, [cursor])

  function onKeyDown(event: React.KeyboardEvent) {
    const from = (event.target as HTMLElement).dataset.day
    if (!from) return
    // Right means "toward the right of the screen", which is earlier in Arabic.
    const right = rtl ? -1 : 1
    const back = (weekday(from) - weekStart + 7) % 7
    const moves: Record<string, () => CalendarDay> = {
      ArrowRight: () => addDays(from, right),
      ArrowLeft: () => addDays(from, -right),
      ArrowDown: () => addDays(from, 7),
      ArrowUp: () => addDays(from, -7),
      Home: () => addDays(from, -back),
      End: () => addDays(from, 6 - back),
      PageUp: () => addMonths(from, -1),
      PageDown: () => addMonths(from, 1),
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    const to = clamp(move())
    follow.current = to !== cursor
    setAt(to)
  }

  const month = cursor.slice(0, 7)
  const turn = (step: 1 | -1, off: boolean, label: string, Icon: typeof ChevronLeft) => (
    <button
      type="button"
      aria-label={label}
      aria-disabled={off}
      onClick={() => !off && setAt(clamp(addMonths(cursor, step)))}
      className="grid size-11 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-30"
    >
      <Icon className="size-4 rtl:rotate-180" aria-hidden />
    </button>
  )
  const title = formatDay(cursor, lang, { month: "long", year: "numeric" })

  return (
    <div data-slot="booking-days" className="rounded-xl border bg-card p-2">
      <div className="flex items-center justify-between gap-2">
        {turn(-1, month <= first.slice(0, 7), t.previousMonth, ChevronLeft)}
        <div aria-live="polite" className="font-semibold">
          {title}
        </div>
        {turn(1, month >= last.slice(0, 7), t.nextMonth, ChevronRight)}
      </div>
      <div ref={grid} role="grid" aria-label={title} onKeyDown={onKeyDown}>
        <div role="row" className="grid grid-cols-7">
          {weeks[1].map((_, i) => {
            const date = addDays(weeks[1][0] ?? cursor, i)
            return (
              <div
                key={date}
                role="columnheader"
                aria-label={formatDay(date, lang, { weekday: "long" })}
                className="truncate py-1 text-center text-xs text-muted-foreground"
              >
                {formatDay(date, lang, { weekday: lang === "ar" ? "narrow" : "short" })}
              </div>
            )
          })}
        </div>
        {weeks.map((week, row) => (
          <div role="row" key={row} className="grid grid-cols-7">
            {week.map((day, i) => {
              if (!day) return <div role="gridcell" key={i} />
              const off = day < first || day > last || !isOpen(day)
              return (
                <div role="gridcell" key={day} aria-selected={day === value} className="py-0.5">
                  <button
                    type="button"
                    data-day={day}
                    tabIndex={day === cursor ? 0 : -1}
                    aria-disabled={off}
                    aria-current={day === first ? "date" : undefined}
                    aria-label={formatDay(day, lang, { weekday: "long", day: "numeric", month: "long" })}
                    onClick={() => {
                      setAt(day)
                      if (!off) onPick(day)
                    }}
                    className={cn(
                      "mx-auto grid size-10 max-w-full place-items-center rounded-full text-sm tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      day === first && "font-bold underline underline-offset-4",
                      day === value && "bg-primary text-primary-foreground hover:bg-primary",
                      off && "text-muted-foreground line-through opacity-40 hover:bg-transparent"
                    )}
                  >
                    {formatDay(day, lang, { day: "numeric" })}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
