"use client"

import * as React from "react"

import {
  addDays,
  addMonths,
  startOfWeek,
  type CalendarDay,
  type CalendarEvent,
} from "./dates"
import type { EventCalendarStrings } from "./dictionary"

export type ViewProps = {
  t: EventCalendarStrings
  rtl: boolean
  timeZone: string
  weekStart: number
  anchor: CalendarDay
  today: CalendarDay
  events: CalendarEvent[]
  format: (day: CalendarDay, options: Intl.DateTimeFormatOptions) => string
  /** A minute of the day as clock text. */
  time: (minutes: number) => string
  onAnchor: (day: CalendarDay) => void
  onOpen: (event: CalendarEvent) => void
  /** Absent when events can't be created. `minutes` null means all day. */
  onNew?: (day: CalendarDay, minutes: number | null) => void
}

/** Arrow, Home, End and Page keys over buttons that carry `data-day`. */
export function useDayKeys({ rtl, anchor, weekStart, onAnchor }: ViewProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const follow = React.useRef(false)

  React.useEffect(() => {
    if (!follow.current) return
    follow.current = false
    ref.current?.querySelector<HTMLElement>(`[data-day="${anchor}"]`)?.focus()
  }, [anchor])

  function onKeyDown(event: React.KeyboardEvent) {
    const from = (event.target as HTMLElement).dataset.day
    if (!from) return
    // Right means "toward the right of the screen", which is earlier in Arabic.
    const right = rtl ? -1 : 1
    const first = startOfWeek(from, weekStart)
    const moves: Record<string, () => CalendarDay> = {
      ArrowRight: () => addDays(from, right),
      ArrowLeft: () => addDays(from, -right),
      ArrowDown: () => addDays(from, 7),
      ArrowUp: () => addDays(from, -7),
      Home: () => first,
      End: () => addDays(first, 6),
      PageUp: () => addMonths(from, -1),
      PageDown: () => addMonths(from, 1),
    }
    const to = moves[event.key]?.()
    if (!to) return
    event.preventDefault()
    follow.current = true
    if (to === anchor) {
      follow.current = false
      ref.current?.querySelector<HTMLElement>(`[data-day="${to}"]`)?.focus()
    } else onAnchor(to)
  }

  return { ref, onKeyDown }
}
