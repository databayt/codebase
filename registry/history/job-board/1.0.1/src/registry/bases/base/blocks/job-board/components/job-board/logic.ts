import type { Opening, Query, Question } from "./types"

export const EMPTY_QUERY: Query = { search: "", place: "", type: "", remote: false }

export const isEmptyQuery = (q: Query) => !q.search && !q.place && !q.type && !q.remote

/** Later pages may repeat what an earlier one held. */
export function unique(openings: Opening[]) {
  const seen = new Set<string>()
  return openings.filter((o) => !seen.has(o.id) && !!seen.add(o.id))
}

/** Only answers to what is asked now, from what is offered now. */
export function currentAnswers(questions: Question[] = [], answers: Record<string, string>) {
  const kept: Record<string, string> = {}
  for (const q of questions) {
    const value = answers[q.id]
    if (value?.trim() && (q.type !== "choice" || q.options.includes(value))) kept[q.id] = value
  }
  return kept
}

/** What the app says about an opening, apart from the reader's own bookmark. */
export const contentOf = (opening: Opening) => JSON.stringify({ ...opening, saved: undefined })

/** A plain check against typing mistakes. The server decides what an address is. */
export function looksLikeEmail(value: string) {
  const at = value.indexOf("@")
  const dot = value.lastIndexOf(".")
  return at > 0 && at === value.lastIndexOf("@") && dot > at + 1 && dot < value.length - 1 && !value.includes(" ")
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

export function formatDay(value: string, lang: string, timeZone: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", { dateStyle: "medium", timeZone }).format(date)
  } catch {
    // An unknown zone.
    return value.slice(0, 10)
  }
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
