"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { eventsOn, placeInColumns, type CalendarDay } from "./dates"
import { useDayKeys, type ViewProps } from "./shared"

const HOUR = 48
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

/** Seven columns of hours. Events that overlap sit side by side. */
export function WeekView({
  days,
  nowMinutes,
  ...props
}: ViewProps & { days: CalendarDay[]; nowMinutes: number }) {
  const { t, rtl, anchor, today, events, timeZone, format, time, onNew, onOpen } = props
  const { ref: grid, onKeyDown } = useDayKeys(props)
  const scroller = React.useRef<HTMLDivElement>(null)
  const perDay = days.map((day) => ({ day, list: eventsOn(events, day, timeZone) }))

  // Open at the start of the working day, not at midnight.
  React.useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 7 * HOUR
  }, [])

  return (
    <div
      ref={grid}
      dir={rtl ? "rtl" : "ltr"}
      onKeyDown={onKeyDown}
      className="overflow-hidden rounded-xl border bg-card"
    >
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label={t.week}
        className="max-h-[32rem] overflow-auto outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <div className="min-w-[40rem]">
          <div className="sticky top-0 z-20 border-b bg-card">
            <div className="flex">
              <div className="sticky start-0 w-14 shrink-0 bg-card" />
              {days.map((day) => (
                <div key={day} className="min-w-0 flex-1 border-s p-1 text-center">
                  <button
                    type="button"
                    data-day={day}
                    tabIndex={day === anchor ? 0 : -1}
                    aria-current={day === today ? "date" : undefined}
                    aria-label={format(day, { weekday: "long", day: "numeric", month: "long" })}
                    onClick={() => (onNew ? onNew(day, 9 * 60) : props.onAnchor(day))}
                    className={cn(
                      "w-full truncate rounded-md py-1 text-xs outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      day === today && "bg-primary text-primary-foreground hover:bg-primary/90"
                    )}
                  >
                    {format(day, { weekday: "short", day: "numeric" })}
                  </button>
                </div>
              ))}
            </div>
            {perDay.some(({ list }) => list.some((item) => item.wholeDay)) && (
              <div className="flex border-t">
                <div className="sticky start-0 flex w-14 shrink-0 items-center justify-center bg-card text-center text-[0.625rem] text-muted-foreground">
                  {t.allDay}
                </div>
                {perDay.map(({ day, list }) => (
                  <div key={day} className="flex min-w-0 flex-1 flex-col gap-0.5 border-s p-0.5">
                    {list
                      .filter((item) => item.wholeDay)
                      .map((item) => (
                        <button
                          key={item.event.id}
                          type="button"
                          onClick={() => onOpen(item.event)}
                          className="truncate rounded-md bg-primary px-1.5 py-0.5 text-start text-xs text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          <bdi>{item.event.title || t.untitled}</bdi>
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="relative flex" style={{ height: 24 * HOUR }}>
            <div aria-hidden className="sticky start-0 z-10 w-14 shrink-0 bg-card">
              {HOURS.slice(1).map((hour) => (
                <div
                  key={hour}
                  className="absolute end-1 -translate-y-1/2 text-[0.625rem] text-muted-foreground tabular-nums"
                  style={{ top: hour * HOUR }}
                >
                  {time(hour * 60)}
                </div>
              ))}
            </div>
            {perDay.map(({ day, list }) => {
              const timed = list.filter((item) => !item.wholeDay)
              const places = placeInColumns(timed)
              return (
                <div
                  key={day}
                  data-column={day}
                  onClick={(event) => {
                    const y = event.clientY - event.currentTarget.getBoundingClientRect().top
                    const minutes = Math.floor((y / HOUR) * 2) * 30
                    onNew?.(day, Math.max(0, Math.min(23 * 60 + 30, minutes)))
                  }}
                  className="relative min-w-0 flex-1 border-s"
                >
                  {HOURS.map((hour) => (
                    <div key={hour} className="border-t first:border-t-0" style={{ height: HOUR }} />
                  ))}
                  {day === today && (
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-destructive"
                      style={{ top: (nowMinutes / 60) * HOUR }}
                    />
                  )}
                  {timed.map((item, i) => {
                    const { column, columns } = places[i]
                    const length = Math.max(item.to - item.from, 30)
                    return (
                      <button
                        key={item.event.id}
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onOpen(item.event)
                        }}
                        aria-label={`${item.event.title || t.untitled}, ${time(item.from)} – ${time(item.to)}`}
                        className="absolute flex flex-col items-start overflow-hidden rounded-md border border-s-4 border-s-primary bg-muted px-1 text-start text-xs outline-none hover:z-10 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50"
                        style={{
                          top: (item.from / 60) * HOUR,
                          height: (length / 60) * HOUR - 1,
                          insetInlineStart: `${(column / columns) * 100}%`,
                          width: `${100 / columns}%`,
                        }}
                      >
                        <bdi className="max-w-full truncate font-medium">
                          {item.event.title || t.untitled}
                        </bdi>
                        {length >= 45 && (
                          <span className="text-muted-foreground tabular-nums">
                            {time(item.from)}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
