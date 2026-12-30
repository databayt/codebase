export type TimetablePeriod = {
  id: string
  name: string
  /** `HH:MM`, on the wall clock of the timetable's own zone. */
  start: string
  end: string
  isBreak?: boolean
}
export type TimetableLesson = {
  id: string
  /** 0 is Sunday, 6 is Saturday. */
  day: number
  periodId: string
  subject: string
  groupId: string
  teacherId?: string
  roomId?: string
}
export type LessonDraft = Omit<TimetableLesson, "id">
export type TimetableName = { id: string; name: string }

export type ViewKind = "group" | "teacher" | "room"
export type TimetableView = { kind: ViewKind; id: string }
export const FIELD = { group: "groupId", teacher: "teacherId", room: "roomId" } as const

export type TimetableClash = { kind: ViewKind; lessonId: string }

export type PlaceRequest = { lesson: LessonDraft; idempotencyKey: string }
export type UpdateRequest = { lesson: TimetableLesson; was: TimetableLesson; idempotencyKey: string }
export type RemoveRequest = { lesson: TimetableLesson; idempotencyKey: string }
export type TimetableRefusal = { ok: false; error?: string; clashes?: TimetableClash[] }
export type PlaceResult = { ok: true; id: string } | TimetableRefusal
export type ChangeResult = { ok: true } | TimetableRefusal

export function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

/** The same lesson whatever its id. */
export const contentOf = (l: LessonDraft) =>
  JSON.stringify([l.day, l.periodId, l.subject, l.groupId, l.teacherId ?? "", l.roomId ?? ""])

/** Who or what is already busy at that day and time, by the periods' own hours. */
export function findClashes(
  draft: LessonDraft,
  lessons: TimetableLesson[],
  periods: TimetablePeriod[],
  ignoreId?: string
): TimetableClash[] {
  const at = periods.find((p) => p.id === draft.periodId)
  if (!at) return []
  const found: TimetableClash[] = []
  for (const other of lessons) {
    if (other.id === ignoreId || other.day !== draft.day) continue
    const theirs = periods.find((p) => p.id === other.periodId)
    if (!theirs) continue
    if (minutesOf(theirs.start) >= minutesOf(at.end) || minutesOf(at.start) >= minutesOf(theirs.end)) continue
    for (const kind of ["group", "teacher", "room"] as const) {
      const mine = draft[FIELD[kind]]
      if (mine && other[FIELD[kind]] === mine) found.push({ kind, lessonId: other.id })
    }
  }
  return found
}

/** The working days in the order of a week that opens on `firstDay`. */
export const weekOrder = (firstDay: number, workingDays: number[]) =>
  Array.from({ length: 7 }, (_, i) => (firstDay + i) % 7).filter((d) => workingDays.includes(d))

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

/** Weekday and minute of the day in `timeZone`. Null without a usable instant and zone. */
export function zoneNow(now: string | undefined, timeZone: string) {
  if (!now) return null
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(now))
    const part = (type: string) => parts.find((p) => p.type === type)!.value
    return { day: DAYS.indexOf(part("weekday")), minute: minutesOf(`${part("hour")}:${part("minute")}`) }
  } catch {
    return null
  }
}

const localeOf = (lang: string) => (lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en-GB")

export const dayName = (day: number, lang: string, width: "long" | "short" = "long") =>
  // 2023-01-01 was a Sunday.
  new Intl.DateTimeFormat(localeOf(lang), { weekday: width, timeZone: "UTC" }).format(Date.UTC(2023, 0, 1 + day))

export const clock = (time: string, lang: string) =>
  new Intl.DateTimeFormat(localeOf(lang), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    minutesOf(time) * 60_000
  )
