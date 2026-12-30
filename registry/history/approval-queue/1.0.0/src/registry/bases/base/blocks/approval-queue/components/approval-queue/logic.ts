import type { ApprovalKind, ApprovalRequest, ApprovalStatus, Decision } from "./types"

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

export const needsReason = (kind: ApprovalKind | undefined, decision: Decision) =>
  (kind?.reasonFor ?? ["reject", "return"]).includes(decision)

export const decidable = (request: ApprovalRequest, me: string) =>
  request.status === "pending" && request.requester.id !== me && request.canDecide !== false

export type Filters = { status: ApprovalStatus | ""; kind: string; search: string }

export function filterRequests(list: ApprovalRequest[], { status, kind, search }: Filters) {
  const words = search.trim().toLocaleLowerCase()
  return list.filter(
    (r) =>
      (!status || r.status === status) &&
      (!kind || r.kind === kind) &&
      (!words ||
        [r.title, r.requester.name, ...(r.facts ?? []).map((f) => f.value)].some((text) =>
          text.toLocaleLowerCase().includes(words)
        ))
  )
}

export function formatWhen(value: string, lang: string, timeZone: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date)
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
