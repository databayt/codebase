"use client"

import * as React from "react"

import {
  rangeOf,
  visibleDays,
  wallClock,
  type CalendarDay,
  type CalendarEvent,
  type CalendarRange,
  type CalendarView,
  type EventInput,
} from "./dates"

export type CalendarSaveResult =
  | { ok: true; event?: CalendarEvent }
  | { ok: false; error?: string }

export type UseEventCalendarOptions = {
  /** Every event that touches the range, including ones that began before it. */
  loadEvents: (
    range: CalendarRange
  ) => Promise<{ ok: true; events: CalendarEvent[] } | { ok: false; error?: string }>
  /** Leave a call out to remove that action. */
  createEvent?: (input: EventInput) => Promise<CalendarSaveResult>
  updateEvent?: (id: string, input: EventInput) => Promise<CalendarSaveResult>
  deleteEvent?: (id: string) => Promise<{ ok: true } | { ok: false; error?: string }>
  /** IANA name, e.g. "UTC". The grid, the form and the ranges all use it. */
  timeZone: string
  /** 0 is Sunday, 6 is Saturday. */
  weekStart: number
  /** The current moment. Read from the device when left out. */
  now?: number | string | Date
  defaultDate?: CalendarDay
  /** Without it, phones open the agenda and wider screens the month. */
  defaultView?: CalendarView
}

const PHONE = "(max-width: 639px)"

function onPhoneChange(notify: () => void) {
  const query = window.matchMedia(PHONE)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}
const onTick = (notify: () => void) => {
  const timer = setInterval(notify, 15_000)
  return () => clearInterval(timer)
}
const never = () => () => {}
// Rounded to the minute, so the snapshot holds still between ticks.
const thisMinute = () => Math.floor(Date.now() / 60_000) * 60_000

type Loaded = { key: string; version: number; events: CalendarEvent[]; error?: string | true }

/** The calendar's state without any markup. */
export function useEventCalendar(options: UseEventCalendarOptions) {
  const { timeZone, weekStart } = options
  // The server knows neither the screen nor the clock, so it renders neither.
  const mounted = React.useSyncExternalStore(never, () => true, () => false)
  const phone = React.useSyncExternalStore(
    onPhoneChange,
    () => window.matchMedia(PHONE).matches,
    () => false
  )
  const deviceNow = React.useSyncExternalStore(onTick, thisMinute, () => 0)
  const now = options.now === undefined ? deviceNow : new Date(options.now).getTime()
  const current = mounted ? wallClock(now, timeZone) : null

  const [picked, setAnchor] = React.useState<CalendarDay | null>(null)
  const [chosen, setView] = React.useState<CalendarView | null>(null)
  const view = chosen ?? options.defaultView ?? (phone ? "agenda" : "month")
  const anchor = picked ?? options.defaultDate ?? current?.day ?? "2000-01-01"
  const days = visibleDays(view, anchor, weekStart)
  const { from, to, firstDay, lastDay } = rangeOf(days, timeZone)
  const key = `${from}|${to}`

  const [loaded, setLoaded] = React.useState<Loaded | null>(null)
  const [version, setVersion] = React.useState(0)
  const calls = React.useRef(options)
  React.useEffect(() => {
    calls.current = options
  })

  React.useEffect(() => {
    if (!mounted) return
    // Cleared when the user leaves the range: a late answer is then dropped.
    let wanted = true
    const settle = (events: CalendarEvent[] | null, error?: string | true) => {
      if (!wanted) return
      setLoaded((old) => ({
        key,
        version,
        events: events ?? (old?.key === key ? old.events : []),
        error,
      }))
    }
    Promise.resolve()
      .then(() => calls.current.loadEvents({ from, to, firstDay, lastDay }))
      .then((result) =>
        result.ok ? settle(result.events) : settle(null, result.error ?? true)
      )
      .catch(() => settle(null, true))
    return () => {
      wanted = false
    }
  }, [mounted, key, version, from, to, firstDay, lastDay])

  const loading = !loaded || loaded.key !== key || loaded.version !== version

  /** Show a change at once, then ask the server again. */
  function changed(edit: (events: CalendarEvent[]) => CalendarEvent[]) {
    setLoaded((old) => old && { ...old, events: edit(old.events) })
    setVersion((v) => v + 1)
  }

  return {
    mounted,
    phone,
    now,
    today: current?.day ?? "",
    nowMinutes: current?.minutes ?? 0,
    view,
    setView,
    anchor,
    setAnchor,
    days,
    events: loaded?.events ?? [],
    loading,
    loadError: loading ? undefined : loaded.error,
    reload: () => setVersion((v) => v + 1),
    changed,
  }
}
