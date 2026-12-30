export type CalendarDay = string // `YYYY-MM-DD`, with no time and no zone.

export type Slot = { /** ISO instant. */ start: string; /** ISO instant. */ end: string }

const DAY_MS = 86_400_000

// Day arithmetic runs on UTC, so a clock change can never skip or repeat a date.
const dayNumber = (day: CalendarDay) => {
  const [y, m, d] = day.split("-").map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}
const dayOfNumber = (n: number): CalendarDay => new Date(n * DAY_MS).toISOString().slice(0, 10)

export const addDays = (day: CalendarDay, n: number) => dayOfNumber(dayNumber(day) + n)

/** 0 is Sunday, 6 is Saturday. */
export const weekday = (day: CalendarDay) => new Date(dayNumber(day) * DAY_MS).getUTCDay()

/** The last day of a shorter month stands in for a day it doesn't have. */
export function addMonths(day: CalendarDay, n: number): CalendarDay {
  const [y, m, d] = day.split("-").map(Number)
  const lastDate = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, lastDate))).toISOString().slice(0, 10)
}

/** The month of `day` as rows of seven, with `null` where another month would be. */
export function monthWeeks(day: CalendarDay, weekStart: number): (CalendarDay | null)[][] {
  const first = `${day.slice(0, 8)}01`
  const next = addMonths(first, 1)
  const cells: (CalendarDay | null)[] = Array((weekday(first) - weekStart + 7) % 7).fill(null)
  for (let at = first; at < next; at = addDays(at, 1)) cells.push(at)
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}

const clocks = new Map<string, Intl.DateTimeFormat>()

// What the wall clock in the zone shows, as milliseconds on the UTC scale. Throws on an unknown zone.
function wall(instant: number, timeZone: string) {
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
  const part: Record<string, string> = {}
  for (const { type, value } of clock.formatToParts(instant)) part[type] = value
  return Date.UTC(+part.year, +part.month - 1, +part.day, +part.hour % 24, +part.minute)
}

export const dayOf = (instant: number, timeZone: string) =>
  new Date(wall(instant, timeZone)).toISOString().slice(0, 10)

/** The instant a day begins in the zone, also where midnight is skipped by a clock change. */
export function dayStart(day: CalendarDay, timeZone: string): number {
  const wanted = dayNumber(day) * DAY_MS
  const offset = (instant: number) => wall(instant, timeZone) - instant
  const before = offset(wanted - DAY_MS)
  const real = [before, offset(wanted + DAY_MS)]
    .filter((o) => offset(wanted - o) === o)
    .map((o) => wanted - o)
  return real.length ? Math.min(...real) : wanted - before
}

/** Keeps the slots of one day that can still be booked: readable, ahead of `now`, once each. */
export function usableSlots(slots: Slot[], day: CalendarDay, timeZone: string, now: number): Slot[] {
  const found = new Map<number, Slot>()
  for (const slot of slots) {
    const start = Date.parse(slot.start)
    if (!(start > now) || !(Date.parse(slot.end) > start)) continue
    if (dayOf(start, timeZone) === day) found.set(start, slot)
  }
  return [...found].sort((a, b) => a[0] - b[0]).map(([, slot]) => slot)
}

const locale = (lang: string) => (lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en")

export function formatDay(day: CalendarDay, lang: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale(lang), { ...options, timeZone: "UTC" }).format(
    dayNumber(day) * DAY_MS
  )
}

export function formatTime(iso: string, lang: string, timeZone: string, withZone = false) {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    ...(withZone && { timeZoneName: "short" }),
  }).format(Date.parse(iso))
}

const offset = (instant: number, timeZone: string) => wall(instant, timeZone) - instant

/** True when the clock shows this time twice, as it does after being turned back. */
const repeats = (instant: number, timeZone: string) =>
  [-60, -30, 30, 60].some(
    (minutes) => wall(instant + minutes * 60_000, timeZone) === wall(instant, timeZone)
  )

/** The zone in words, without summer or winter in the name. */
export function zoneName(lang: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat(locale(lang), {
    timeZone,
    timeZoneName: "longGeneric",
  }).formatToParts(0)
  return parts.find((part) => part.type === "timeZoneName")?.value ?? timeZone
}

/**
 * The two ends of a slot as text, with the end's date when it is not the start's.
 * Both name their offset when the clock time alone would mislead.
 */
export function slotTimes(slot: Slot, lang: string, timeZone: string) {
  const start = Date.parse(slot.start)
  const end = Date.parse(slot.end)
  const zoned =
    offset(start, timeZone) !== offset(end, timeZone) ||
    repeats(start, timeZone) ||
    repeats(end, timeZone)
  const first = dayOf(start, timeZone)
  const last = dayOf(end, timeZone)
  const date = first === last ? "" : ` (${formatDay(last, lang, { day: "numeric", month: "short" })})`
  return {
    start: formatTime(slot.start, lang, timeZone, zoned),
    end: formatTime(slot.end, lang, timeZone, zoned) + date,
  }
}

export function formatRange(slot: Slot, lang: string, timeZone: string) {
  const { start, end } = slotTimes(slot, lang, timeZone)
  // Isolated, so the pair keeps its order inside Arabic text.
  return `\u2068${start}\u2069 – \u2068${end}\u2069`
}

/**
 * Arabic formatting puts invisible marks around a Latin symbol, which show as
 * "$US 20.00". Without them, and isolated, it reads "20.00 US$" anywhere.
 */
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || /\p{Script=Arabic}/u.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export function formatMoney(minor: number, currency: string, lang: string) {
  const format = new Intl.NumberFormat(locale(lang), { style: "currency", currency })
  return inOrder(format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)), lang)
}
