"use client"

import { cn } from "@/lib/utils"

import { eventsOn, type CalendarDay } from "./dates"
import type { ViewProps } from "./shared"

/** The days that have events, soonest first. */
export function AgendaView({
  days,
  loading,
  ...props
}: ViewProps & { days: CalendarDay[]; loading: boolean }) {
  const { t, today, events, timeZone, format, time, onOpen } = props
  const busy = days
    .map((day) => ({ day, list: eventsOn(events, day, timeZone) }))
    .filter(({ list }) => list.length)

  if (!busy.length) {
    return (
      <div className="rounded-xl border bg-card px-4 py-12 text-center text-sm text-muted-foreground">
        {loading ? t.loading : t.empty}
      </div>
    )
  }

  return (
    <div className="divide-y rounded-xl border bg-card">
      {busy.map(({ day, list }) => (
        <div key={day} role="group" aria-label={format(day, { dateStyle: "full" })} className="p-3">
          <div
            aria-hidden
            className={cn("mb-1 text-sm font-medium", day === today && "text-primary")}
          >
            {day === today && `${t.today} · `}
            {format(day, { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <ul className="m-0 list-none p-0">
            {list.map((item) => (
              <li key={item.event.id} className="m-0">
                <button
                  type="button"
                  onClick={() => onOpen(item.event)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-md px-2 py-1.5 text-start text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex w-20 shrink-0 flex-col text-xs text-muted-foreground tabular-nums">
                    {item.wholeDay ? (
                      t.allDay
                    ) : (
                      <>
                        <span>{time(item.from)}</span>
                        <span>{time(item.to)}</span>
                      </>
                    )}
                  </span>
                  <span aria-hidden className="h-6 w-1 shrink-0 rounded-full bg-primary" />
                  <bdi className="min-w-0 break-words">{item.event.title || t.untitled}</bdi>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
