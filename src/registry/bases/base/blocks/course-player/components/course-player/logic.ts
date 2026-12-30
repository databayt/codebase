import type { Course, CourseProgress, Lesson, Ranges } from "./types"

/** Sorted, overlaps joined, rubbish dropped. */
export function mergeRanges(ranges: Ranges | undefined): Ranges {
  const good = (Array.isArray(ranges) ? ranges : [])
    .filter((r) => Array.isArray(r) && Number.isFinite(r[0]) && Number.isFinite(r[1]) && r[0] >= 0 && r[1] > r[0])
    .sort((a, b) => a[0] - b[0])
  const out: Ranges = []
  for (const [from, to] of good) {
    const last = out[out.length - 1]
    // A quarter second is the gap between two ticks, not a skip.
    if (last && from <= last[1] + 0.3) last[1] = Math.max(last[1], to)
    else out.push([from, to])
  }
  return out
}

export function watchedShare(ranges: Ranges, duration: number) {
  if (!(duration > 0) || !Number.isFinite(duration)) return 0
  const seconds = mergeRanges(ranges).reduce((sum, [from, to]) => sum + Math.max(0, Math.min(to, duration) - from), 0)
  return Math.min(1, seconds / duration)
}

export const lessonsOf = (course: Course): Lesson[] => course.sections.flatMap((s) => s.lessons)

/** Where to open: the unfinished lesson last begun, else the first unfinished one that is open. */
export function firstLesson(course: Course, progress: CourseProgress) {
  const open = lessonsOf(course).filter((l) => !l.locked)
  const left = open.filter((l) => !progress[l.id]?.done)
  return (left.find((l) => progress[l.id]?.position) ?? left[0] ?? open[0] ?? lessonsOf(course)[0])?.id
}

export function resumeAt(position: number | undefined, duration: number) {
  if (!position || !Number.isFinite(position) || position < 3) return 0
  if (duration > 0 && position > duration - 5) return 0
  return position - 2
}

// Built from names, so a script address can never pass.
const SAFE = ["http", "https", "mailto", "blob"].map((s) => `${s}:`)

export function safeHref(href: string) {
  const text = href.trim()
  if (text.startsWith("/") && !text.startsWith("//") && !text.startsWith("/\\")) return text
  try {
    return SAFE.includes(new URL(text).protocol) ? text : null
  } catch {
    return null
  }
}

export function clock(seconds: number) {
  const all = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const hours = Math.floor(all / 3600)
  const pad = (n: number) => String(n).padStart(2, "0")
  const minutes = Math.floor(all / 60) % 60
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(all % 60)}`
}

// randomUUID is missing on plain http.
export const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")
