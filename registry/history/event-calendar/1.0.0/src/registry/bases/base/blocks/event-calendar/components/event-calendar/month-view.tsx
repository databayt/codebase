"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { eventsOn, type CalendarDay } from "./dates"
import { useDayKeys, type ViewProps } from "./shared"

const SHOWN = 2

/** A grid of whole weeks. One day is in the tab order; arrow keys move it. */
export function MonthView({
  weeks,
  compact,
  onMore,
  ...props
}: ViewProps & {
  weeks: CalendarDay[][]
  /** Small screens: dots instead of titles, and a tap opens the agenda. */
  compact: boolean
  onMore: (day: CalendarDay) => void
}) {
  const { t, rtl, anchor, today, events, timeZone, format } = props
  const { ref: grid, onKeyDown } = useDayKeys(props)
  const canAdd = Boolean(props.onNew)
  const press = (day: CalendarDay) => (compact || !canAdd ? onMore(day) : props.onNew!(day, null))

  return (
    <div
      ref={grid}
      role="grid"
      aria-label={format(anchor, { month: "long", year: "numeric" })}
      dir={rtl ? "rtl" : "ltr"}
      onKeyDown={onKeyDown}
      className="overflow-hidden rounded-xl border bg-card"
    >
      <div role="row" className="grid grid-cols-7 border-b bg-muted/40">
        {weeks[0].map((day) => (
          <div
            key={day}
            role="columnheader"
            className="truncate py-2 text-center text-xs text-muted-foreground"
          >
            <span aria-hidden className="sm:hidden">
              {format(day, { weekday: "narrow" })}
            </span>
            <span className="max-sm:sr-only">{format(day, { weekday: "short" })}</span>
          </div>
        ))}
      </div>
      {weeks.map((week) => (
        <div role="row" key={week[0]} className="grid grid-cols-7 border-b last:border-b-0">
          {week.map((day) => {
            const list = eventsOn(events, day, timeZone)
            const outside = day.slice(0, 7) !== anchor.slice(0, 7)
            const more = list.length - SHOWN
            return (
              <div
                key={day}
                role="gridcell"
                onClick={() => press(day)}
                className={cn(
                  "flex min-h-14 min-w-0 cursor-pointer flex-col items-stretch gap-1 border-e p-1 last:border-e-0 sm:min-h-28",
                  outside && "bg-muted/30"
                )}
              >
                <button
                  type="button"
                  data-day={day}
                  tabIndex={day === anchor ? 0 : -1}
                  aria-current={day === today ? "date" : undefined}
                  aria-label={`${format(day, { weekday: "long", day: "numeric", month: "long" })}${
                    list.length ? `, ${t.count.replace("{n}", String(list.length))}` : ""
                  }`}
                  onClick={(event) => {
                    event.stopPropagation()
                    press(day)
                  }}
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center self-center rounded-full text-xs tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:self-start",
                    outside && "text-muted-foreground",
                    day === today && "bg-primary text-primary-foreground hover:bg-primary/90"
                  )}
                >
                  {format(day, { day: "numeric" })}
                </button>
                {compact ? (
                  <span aria-hidden className="flex justify-center gap-0.5">
                    {list.slice(0, 3).map((item) => (
                      <span key={item.event.id} className="size-1.5 rounded-full bg-primary" />
                    ))}
                  </span>
                ) : (
                  <>
                    {list.slice(0, more === 1 ? SHOWN + 1 : SHOWN).map((item) => (
                      <button
                        key={item.event.id}
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          props.onOpen(item.event)
                        }}
                        className={cn(
                          "w-full truncate rounded-md px-1.5 py-0.5 text-start text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          item.wholeDay
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted hover:bg-muted/70"
                        )}
                      >
                        {!item.wholeDay && (
                          <span className="me-1 text-muted-foreground tabular-nums">
                            {props.time(item.from)}
                          </span>
                        )}
                        <bdi>{item.event.title || t.untitled}</bdi>
                      </button>
                    ))}
                    {more > 1 && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onMore(day)
                        }}
                        className="rounded-md px-1.5 text-start text-xs text-muted-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {t.more.replace("{n}", String(more))}
                      </button>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
