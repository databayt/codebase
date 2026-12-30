export type AssignmentTask = {
  id: string
  title: string
  instructions: string
  /** An instant with its offset, such as `2026-03-04T21:00:00Z`. */
  dueAt: string
  maxScore: number
  /** When given, the mark is the sum of these and `maxScore` should match. */
  rubric?: { id: string; label: string; max: number }[]
  allowLate?: boolean
  allowResubmit?: boolean
  maxFiles?: number
  maxBytes?: number
  /** Extensions without the dot, such as `pdf`. Empty means any. */
  fileTypes?: string[]
}
export type WorkFile = { id: string; name: string; size: number; url?: string }
export type Returned = {
  score: number
  comment: string
  rubric?: Record<string, number>
  returnedAt: string
}
export type Submission = {
  version: string
  text: string
  files: WorkFile[]
  submittedAt?: string
  late?: boolean
  returned?: Returned
}

export type UploadRequest = {
  assignmentId: string
  file: File
  /** 0 to 1. */
  onProgress: (fraction: number) => void
  signal: AbortSignal
}
export type UploadResult = { ok: true; file: WorkFile } | { ok: false; error?: string }
export type DraftRequest = { assignmentId: string; text: string; fileIds: string[]; version: string | null }
export type DraftResult = { ok: true; version: string } | { ok: false; error?: string; current?: Submission }
export type SubmitRequest = DraftRequest & { idempotencyKey: string }
export type SubmitResult =
  | { ok: true; version: string; submittedAt: string; late?: boolean }
  | { ok: false; error?: string }

export type ReturnItem = {
  personId: string
  /** The submission that was marked. Refuse if there is a newer one. */
  version: string
  score: number
  comment: string
  rubric?: Record<string, number>
}
export type ReturnRequest = { assignmentId: string; returns: ReturnItem[]; idempotencyKey: string }
export type ReturnResult =
  | { ok: true; results: { personId: string; ok: boolean; error?: string }[] }
  | { ok: false; error?: string }

/** The link if it is relative, `http`, `https` or `mailto`. Script and data addresses are refused. */
export function safeHref(url: string | undefined): string | undefined {
  if (!url) return undefined
  // Browsers ignore line breaks and tabs anywhere, and spaces at the ends, so they go first.
  let clean = ""
  for (const char of url) if (char.charCodeAt(0) >= 32) clean += char
  clean = clean.trim()
  const colon = clean.indexOf(":")
  const path = clean.search(/[/?#]/)
  if (colon < 0 || (path >= 0 && path < colon)) return clean || undefined
  return ["http", "https", "mailto"].includes(clean.slice(0, colon).toLowerCase()) ? clean : undefined
}

export function fileProblem(file: { name: string; size: number }, task: AssignmentTask, held: number) {
  if (held >= (task.maxFiles ?? 5)) return "tooMany" as const
  if (file.size > (task.maxBytes ?? 10_000_000)) return "tooBig" as const
  if (file.size === 0) return "emptyFile" as const
  const dot = file.name.lastIndexOf(".")
  const type = dot < 0 ? "" : file.name.slice(dot + 1).toLowerCase()
  if (task.fileTypes?.length && !task.fileTypes.includes(type)) return "wrongType" as const
  return null
}

/** A mark from 0 to `max` with up to two decimals, in Latin or Arabic digits. */
export function parseScore(text: string, max: number): number | null {
  const typed = text.trim()
  // 1,250 is a thousand to some readers and one and a quarter to others.
  if (!typed || typed.length > 9 || /^(?![0٠۰]*,)\p{Nd}+,\p{Nd}{3}$/u.test(typed)) return null
  let plain = ""
  for (const char of typed) {
    const code = char.charCodeAt(0)
    const zero = [48, 0x660, 0x6f0].find((z) => code >= z && code <= z + 9)
    if (zero !== undefined) plain += code - zero
    else if (char === "." || char === "," || char === "٫") plain += "."
    else return null
  }
  const parts = plain.split(".")
  if (parts.length > 2 || !parts[0] || (parts[1]?.length ?? 0) > 2) return null
  const value = Number(plain)
  return value <= max ? value : null
}

const localeOf = (lang: string) => (lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en-GB")

/** The instant as read in `timeZone`, with the zone named. */
export function formatInstant(instant: string, lang: string, timeZone: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return instant
  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }
  // Zone names differ between server and browser builds of Intl, so the id is printed as it is.
  try {
    return `${new Intl.DateTimeFormat(localeOf(lang), { ...options, timeZone }).format(date)} (${timeZone})`
  } catch {
    return `${new Intl.DateTimeFormat(localeOf(lang), { ...options, timeZone: "UTC" }).format(date)} (UTC)`
  }
}

export const formatNumber = (value: number, lang: string) =>
  value.toLocaleString(lang === "ar" ? "ar-u-nu-arab" : "en", { maximumFractionDigits: 2 })

export const isPast = (now: string, dueAt: string) => Date.parse(now) > Date.parse(dueAt)

// randomUUID is missing on plain http.
export const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

/** Storage that may be full, blocked or absent. */
export function readStored(name: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(name) ?? "null")
  } catch {
    return null
  }
}
export function writeStored(name: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(name)
    else window.localStorage.setItem(name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
