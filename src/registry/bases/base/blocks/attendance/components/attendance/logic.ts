export const STATUSES = ["present", "absent", "late", "excused"] as const
export type AttendanceStatus = (typeof STATUSES)[number]

export type AttendancePerson = { id: string; name: string; code?: string }
export type AttendanceMark = { status: AttendanceStatus; reason?: string; minutes?: number }
export type AttendanceRecord = AttendanceMark & { personId: string }

export type AttendanceChange = AttendanceMark & {
  personId: string
  /** What was on screen as saved when the person was marked. Refuse if yours differs. */
  was: AttendanceMark | null
}
export type AttendanceSaveRequest = {
  groupId: string
  /** `YYYY-MM-DD`, a calendar day with no time zone. */
  day: string
  session?: string
  version: string
  marks: AttendanceChange[]
  /** The same request is sent again with the same key until it is answered. */
  idempotencyKey: string
}
export type AttendanceConflict = { personId: string; theirs: AttendanceMark | null }
export type AttendanceSaveResult =
  | { ok: true; version: string; conflicts?: AttendanceConflict[] }
  | { ok: false; error?: string; version?: string; conflicts?: AttendanceConflict[] }

export type HistoryRequest = { groupId: string; personId: string; from: string; to: string }
export type HistoryDay = { day: string; status: AttendanceStatus }
export type HistoryResult = { ok: true; days: HistoryDay[] } | { ok: false; error?: string }

/** A mark as typed: the minutes stay text until they are sent. */
export type Draft = { status: AttendanceStatus; reason: string; minutes: string; base: AttendanceMark | null }

export const same = (a: AttendanceMark | null, b: AttendanceMark | null) =>
  a === b ||
  (!!a && !!b && a.status === b.status && (a.reason ?? "") === (b.reason ?? "") && (a.minutes ?? null) === (b.minutes ?? null))

const digit = (char: string) => {
  const code = char.charCodeAt(0)
  for (const zero of [48, 0x660, 0x6f0]) if (code >= zero && code <= zero + 9) return code - zero
  return -1
}

/** Whole minutes from 1 to 600, in Latin or Arabic digits. Anything else is null. */
export function parseMinutes(text: string): number | null {
  const typed = text.trim()
  if (!typed || typed.length > 3) return null
  let total = 0
  for (const char of typed) {
    const n = digit(char)
    if (n < 0) return null
    total = total * 10 + n
  }
  return total >= 1 && total <= 600 ? total : null
}

/** The draft as a mark: a reason and minutes are kept only where they apply. */
export function toMark(draft: Draft): AttendanceMark {
  const reason = draft.status === "present" ? "" : draft.reason.trim()
  const minutes = draft.status === "late" ? parseMinutes(draft.minutes) : null
  return { status: draft.status, ...(reason && { reason }), ...(minutes !== null && { minutes }) }
}

export const badMinutes = (draft: Draft) =>
  draft.status === "late" && draft.minutes.trim() !== "" && parseMinutes(draft.minutes) === null

/** For search: no vowel marks or stretching, one form of each look-alike letter, Latin digits. */
export function fold(text: string) {
  const plain = text.normalize("NFKD").replace(/\p{M}|\u0640/gu, "")
  let out = ""
  for (const char of plain.toLowerCase()) {
    const n = digit(char)
    out += n >= 0 ? String(n) : char === "ى" ? "ي" : char === "ة" ? "ه" : char === "ٱ" ? "ا" : char
  }
  return out.trim()
}

export type Tally = Record<AttendanceStatus, number>

/** Present and late out of the marked days that were not excused. Null when there are none. */
export function rate(tally: Tally) {
  const counted = tally.present + tally.late + tally.absent
  return counted ? Math.round(((tally.present + tally.late) / counted) * 100) : null
}

export const tallyOf = (statuses: AttendanceStatus[]) =>
  statuses.reduce<Tally>((t, s) => ({ ...t, [s]: t[s] + 1 }), { present: 0, absent: 0, late: 0, excused: 0 })

// Days are moved in UTC, so no daylight-saving change can skip or repeat one.
export const dayDate = (day: string) => new Date(`${day}T00:00:00Z`)
export const isDay = (day: string) => {
  const date = dayDate(day)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
}

/** First and last day of the month `offset` months from the month of `day`. */
export function monthOf(day: string, offset = 0) {
  const date = dayDate(isDay(day) ? day : "2000-01-01")
  const at = (month: number, last: number) =>
    new Date(Date.UTC(date.getUTCFullYear(), month, last)).toISOString().slice(0, 10)
  return { from: at(date.getUTCMonth() + offset, 1), to: at(date.getUTCMonth() + offset + 1, 0) }
}

export function formatDay(day: string, lang: string, options: Intl.DateTimeFormatOptions) {
  if (!isDay(day)) return day
  const locale = lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en-GB"
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(dayDate(day))
}
