export type CalendarEvent = {
  id: string
  title: string
  /** Timed: an ISO instant such as `2026-03-04T09:00:00Z`. All-day: a `CalendarDay`. */
  start: string
  /** Same form as `start`. For an all-day event it is the last day, included. */
  end: string
  allDay?: boolean
  notes?: string
  /** Shown, but not editable. Your server must still refuse the change. */
  readOnly?: boolean
}

/** A calendar date as `YYYY-MM-DD`. It has no time and no time zone. */
export type CalendarDay = string

export type EventInput = Pick<CalendarEvent, "title" | "start" | "end"> & {
  allDay: boolean
  notes: string
}

export type CalendarView = "month" | "week" | "agenda"

export type CalendarRange = {
  /** Midnight that opens the first visible day, in the calendar's zone. */
  from: string
  /** Midnight that closes the last visible day (not included). */
  to: string
  firstDay: CalendarDay
  lastDay: CalendarDay
}

const DAY_MS = 86_400_000
export const AGENDA_DAYS = 30

// Day arithmetic runs on UTC, so no daylight-saving change can skip or repeat a date.
const dayNumber = (day: CalendarDay) => {
  const [y, m, d] = day.split("-").map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}
const dayOfNumber = (n: number): CalendarDay => new Date(n * DAY_MS).toISOString().slice(0, 10)

export const isDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && dayOfNumber(dayNumber(text)) === text

export const addDays = (day: CalendarDay, n: number) => dayOfNumber(dayNumber(day) + n)

/** 0 is Sunday, 6 is Saturday. */
export const weekday = (day: CalendarDay) => new Date(dayNumber(day) * DAY_MS).getUTCDay()

export const startOfWeek = (day: CalendarDay, weekStart: number) =>
  addDays(day, -((weekday(day) - weekStart + 7) % 7))

export const daysFrom = (first: CalendarDay, count: number) =>
  Array.from({ length: count }, (_, i) => addDays(first, i))

/** Jan 31 plus one month is the last day of February, not a day in March. */
export function addMonths(day: CalendarDay, n: number): CalendarDay {
  const [y, m, d] = day.split("-").map(Number)
  const lastDate = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, lastDate))).toISOString().slice(0, 10)
}

export function monthWeeks(day: CalendarDay, weekStart: number): CalendarDay[][] {
  const first = `${day.slice(0, 8)}01`
  const last = addDays(addMonths(first, 1), -1)
  const weeks: CalendarDay[][] = []
  for (let at = startOfWeek(first, weekStart); at <= last; at = addDays(at, 7)) {
    weeks.push(daysFrom(at, 7))
  }
  return weeks
}

const clocks = new Map<string, Intl.DateTimeFormat>()

/** What the wall clock in `timeZone` shows at an instant. Throws on an unknown zone. */
export function wallClock(instant: number, timeZone: string) {
  let clock = clocks.get(timeZone)
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
    clocks.set(timeZone, clock)
  }
  const parts: Record<string, string> = {}
  for (const part of clock.formatToParts(instant)) parts[part.type] = part.value
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute),
  }
}

/**
 * The instant at which `timeZone` shows this day and minute. A time the clocks
 * jump over moves forward; a time they show twice means the first one.
 */
export function toInstant(day: CalendarDay, minutes: number, timeZone: string): number {
  const wanted = dayNumber(day) * DAY_MS + minutes * 60_000
  const offset = (instant: number) => {
    const shown = wallClock(instant, timeZone)
    return dayNumber(shown.day) * DAY_MS + shown.minutes * 60_000 - instant
  }
  const before = offset(wanted - DAY_MS)
  const after = offset(wanted + DAY_MS)
  const real = [before, after]
    .filter((o) => offset(wanted - o) === o)
    .map((o) => wanted - o)
  return real.length ? Math.min(...real) : wanted - before
}

export type Span = {
  first: CalendarDay
  last: CalendarDay
  /** Minutes after midnight on the first and on the last day. */
  from: number
  to: number
}

/** Where an event sits in the grid, or null when its dates can't be read. */
export function spanOf(event: CalendarEvent, timeZone: string): Span | null {
  if (event.allDay) {
    if (!isDay(event.start) || !isDay(event.end)) return null
    const last = event.end < event.start ? event.start : event.end
    return { first: event.start, last, from: 0, to: 1440 }
  }
  const startAt = Date.parse(event.start)
  const endAt = Date.parse(event.end)
  if (Number.isNaN(startAt) || Number.isNaN(endAt)) return null
  const start = wallClock(startAt, timeZone)
  const end = wallClock(Math.max(startAt, endAt), timeZone)
  // Ending exactly at midnight does not put the event on the next day.
  if (end.minutes === 0 && end.day > start.day) {
    return { first: start.day, last: addDays(end.day, -1), from: start.minutes, to: 1440 }
  }
  const sameDay = end.day <= start.day
  return {
    first: start.day,
    last: sameDay ? start.day : end.day,
    from: start.minutes,
    to: sameDay ? Math.max(start.minutes, end.minutes) : end.minutes,
  }
}

export type DayEvent = {
  event: CalendarEvent
  /** The part of this day the event covers, in minutes. */
  from: number
  to: number
  /** Drawn in the all-day row: all-day events and whole days inside a long one. */
  wholeDay: boolean
}

/** The events that touch a day: whole-day ones first, then by start time. */
export function eventsOn(events: CalendarEvent[], day: CalendarDay, timeZone: string): DayEvent[] {
  const found: DayEvent[] = []
  for (const event of events) {
    const span = spanOf(event, timeZone)
    if (!span || day < span.first || day > span.last) continue
    const from = day === span.first ? span.from : 0
    const to = day === span.last ? span.to : 1440
    const wholeDay = Boolean(event.allDay) || (from === 0 && to === 1440)
    found.push({ event, from, to, wholeDay })
  }
  return found.sort(
    (a, b) =>
      Number(b.wholeDay) - Number(a.wholeDay) ||
      a.from - b.from ||
      a.event.title.localeCompare(b.event.title)
  )
}

export function visibleDays(view: CalendarView, anchor: CalendarDay, weekStart: number) {
  if (view === "week") return daysFrom(startOfWeek(anchor, weekStart), 7)
  if (view === "agenda") return daysFrom(anchor, AGENDA_DAYS)
  return monthWeeks(anchor, weekStart).flat()
}

export function rangeOf(days: CalendarDay[], timeZone: string): CalendarRange {
  const firstDay = days[0]
  const lastDay = days[days.length - 1]
  return {
    firstDay,
    lastDay,
    from: new Date(toInstant(firstDay, 0, timeZone)).toISOString(),
    to: new Date(toInstant(addDays(lastDay, 1), 0, timeZone)).toISOString(),
  }
}

export function shiftAnchor(view: CalendarView, anchor: CalendarDay, step: 1 | -1) {
  if (view === "month") return addMonths(anchor, step)
  return addDays(anchor, step * (view === "week" ? 7 : AGENDA_DAYS))
}

/**
 * Columns for one day's timed events. Events that overlap, directly or through
 * a chain, share the width; `minLength` is the shortest height that is drawn.
 */
export function placeInColumns(items: { from: number; to: number }[], minLength = 30) {
  const placed = items.map(() => ({ column: 0, columns: 1 }))
  const order = items
    .map((item, index) => ({ index, from: item.from, to: Math.max(item.to, item.from + minLength) }))
    .sort((a, b) => a.from - b.from || b.to - a.to)
  let group: number[] = []
  let ends: number[] = []
  const close = () => {
    for (const index of group) placed[index].columns = ends.length
    group = []
    ends = []
  }
  for (const item of order) {
    if (group.length && item.from >= Math.max(...ends)) close()
    let column = ends.findIndex((end) => end <= item.from)
    if (column < 0) column = ends.length
    ends[column] = item.to
    placed[item.index].column = column
    group.push(item.index)
  }
  close()
  return placed
}

export type EventForm = {
  title: string
  allDay: boolean
  startDay: CalendarDay
  startTime: string
  endDay: CalendarDay
  endTime: string
  notes: string
}

export const clockText = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

const minutesOf = (text: string) => {
  const match = /^(\d{2}):(\d{2})/.exec(text)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

/** A new one-hour event, or an all-day one when `minutes` is null. */
export function blankForm(day: CalendarDay, minutes: number | null): EventForm {
  const from = minutes ?? 9 * 60
  const to = from + 60
  return {
    title: "",
    notes: "",
    allDay: minutes === null,
    startDay: day,
    startTime: clockText(from),
    endDay: minutes !== null && to >= 1440 ? addDays(day, 1) : day,
    endTime: clockText(to % 1440),
  }
}

export function formOf(event: CalendarEvent, timeZone: string): EventForm {
  const base = { title: event.title, notes: event.notes ?? "", allDay: Boolean(event.allDay) }
  const span = spanOf(event, timeZone)
  if (event.allDay || !span) {
    const from = span?.first ?? ""
    return { ...base, startDay: from, endDay: span?.last ?? from, startTime: "09:00", endTime: "10:00" }
  }
  const end = wallClock(Math.max(Date.parse(event.start), Date.parse(event.end)), timeZone)
  return {
    ...base,
    startDay: span.first,
    startTime: clockText(span.from),
    endDay: end.day,
    endTime: clockText(end.minutes),
  }
}

/** Changing the start moves the end with it, so the length stays the same. */
export function moveStart(form: EventForm, startDay: string, startTime: string): EventForm {
  const next = { ...form, startDay, startTime }
  const at = (day: string, time: string) => {
    const minutes = minutesOf(time)
    return isDay(day) && minutes !== null ? dayNumber(day) * 1440 + minutes : null
  }
  const before = at(form.startDay, form.startTime)
  const after = at(startDay, startTime)
  const end = at(form.endDay, form.endTime)
  if (before === null || after === null || end === null) return next
  const moved = end + after - before
  return { ...next, endDay: dayOfNumber(Math.floor(moved / 1440)), endTime: clockText(moved % 1440) }
}

export type FormProblem = "title" | "date" | "order"

export function readForm(
  form: EventForm,
  timeZone: string,
  original?: CalendarEvent
): { input: EventInput } | { problem: FormProblem } {
  const title = form.title.trim()
  if (!title) return { problem: "title" }
  if (!isDay(form.startDay) || !isDay(form.endDay)) return { problem: "date" }
  const notes = form.notes.trim()
  if (form.allDay) {
    if (form.endDay < form.startDay) return { problem: "order" }
    return { input: { title, notes, allDay: true, start: form.startDay, end: form.endDay } }
  }
  const startMinutes = minutesOf(form.startTime)
  const endMinutes = minutesOf(form.endTime)
  if (startMinutes === null || endMinutes === null) return { problem: "date" }
  // A time the user left alone keeps its exact instant. Reading it back from the
  // wall clock would move an event sitting in the hour that happens twice.
  const old = original && !original.allDay ? formOf(original, timeZone) : null
  const startAt =
    old && old.startDay === form.startDay && old.startTime === form.startTime
      ? Date.parse(original!.start)
      : toInstant(form.startDay, startMinutes, timeZone)
  const endAt =
    old && old.endDay === form.endDay && old.endTime === form.endTime
      ? Date.parse(original!.end)
      : toInstant(form.endDay, endMinutes, timeZone)
  if (!(endAt > startAt)) return { problem: "order" }
  const iso = (instant: number) => new Date(instant).toISOString()
  return { input: { title, notes, allDay: false, start: iso(startAt), end: iso(endAt) } }
}
