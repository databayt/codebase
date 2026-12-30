import type { DocumentRecord, Requirement, Status } from "./types"

/** The calendar day at `instant` in `timeZone`, counted from 1970. */
export function dayIn(instant: string, timeZone: string): number | null {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return null
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)
  } catch {
    // An unknown zone.
    return null
  }
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return Date.UTC(part("year"), part("month") - 1, part("day")) / 86400000
}

/** A YYYY-MM-DD date as a day count, or null when it is not a real date. */
export function dayOf(value: string): number | null {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!found) return null
  const time = Date.UTC(Number(found[1]), Number(found[2]) - 1, Number(found[3]))
  return new Date(time).toISOString().startsWith(value) ? time / 86400000 : null
}

export function statusOf(record: DocumentRecord | undefined, today: number | null, soonDays: number): Status {
  if (record?.skipped) return "skipped"
  if (!record?.file) return "missing"
  if (record.review === "refused") return "refused"
  const last = record.expiresOn ? dayOf(record.expiresOn) : undefined
  if (last !== undefined) {
    // A date that cannot be judged is never counted as accepted.
    if (last === null || today === null) return "sent"
    if (last < today) return "expired"
  }
  if (record.review !== "accepted") return "sent"
  return last !== undefined && today !== null && last - today <= soonDays ? "expiring" : "accepted"
}

export function progressOf(requirements: Requirement[], status: (id: string) => Status) {
  const counted = requirements.filter((r) => r.required !== false && status(r.id) !== "skipped")
  const count = (...wanted: Status[]) => counted.filter((r) => wanted.includes(status(r.id))).length
  return {
    total: counted.length,
    done: count("accepted", "expiring"),
    waiting: count("sent"),
    todo: count("missing", "refused", "expired"),
    soon: count("expiring"),
  }
}

export type FileProblem = "type" | "size" | "empty"

export function checkFile(file: { name: string; size: number }, rule: Pick<Requirement, "fileTypes" | "maxBytes">): FileProblem | null {
  if (!file.size) return "empty"
  if (file.size > (rule.maxBytes ?? 10_000_000)) return "size"
  const dot = file.name.lastIndexOf(".")
  const extension = dot < 0 ? "" : file.name.slice(dot + 1).toLowerCase()
  return rule.fileTypes?.length && !rule.fileTypes.some((t) => t.toLowerCase() === extension) ? "type" : null
}

const SCHEMES = ["http", "https", "mailto"].map((scheme) => `${scheme}:`)

/** An address safe to put in a link: web, mail, or a path on this site. */
export function safeHref(url: string): string | null {
  // A browser drops tabs and line breaks inside an address before reading it.
  for (let i = 0; i < url.length; i++) if (url.charCodeAt(i) < 32) return null
  if (url.startsWith("/")) return url[1] === "/" || url[1] === "\\" ? null : url
  try {
    const parsed = new URL(url)
    return SCHEMES.includes(parsed.protocol) ? parsed.href : null
  } catch {
    return null
  }
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
