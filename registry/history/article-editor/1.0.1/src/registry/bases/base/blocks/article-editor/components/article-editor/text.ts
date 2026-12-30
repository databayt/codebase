import type { ArticleBlock, ArticleContent, Mark } from "./types"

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

export function safeImage(url: string): string | null {
  if (url.startsWith("blob:") || ["png", "jpeg", "gif", "webp", "svg+xml"].some((kind) => url.startsWith(`data:image/${kind}`))) return url
  const href = safeHref(url)
  return href && !href.startsWith("mailto:") ? href : null
}

const WORD = /[\p{L}\p{N}]/u
const VOWEL_MARK = /[\p{M}ـ]/u

/** An address from a title. Arabic letters stay unless `transliterate` changes them. */
export function slugFrom(title: string, transliterate?: (title: string) => string) {
  let source = title
  try {
    source = transliterate?.(title) ?? title
  } catch {
    // The app's function failed: the title itself still makes an address.
  }
  let out = ""
  let gap = false
  // One pass, one character at a time: no pattern that can backtrack.
  for (const char of source.slice(0, 2000).normalize("NFKC").toLowerCase()) {
    if (VOWEL_MARK.test(char)) continue
    if (!WORD.test(char)) {
      gap = true
      continue
    }
    if (gap && out) out += "-"
    out += char
    gap = false
    if (out.length >= 80) break
  }
  return out
}

/** Moves marks along with an edit, found by what the two texts still share. */
export function shiftMarks(marks: Mark[], before: string, after: string): Mark[] {
  if (!marks.length || before === after) return marks
  const most = Math.min(before.length, after.length)
  let head = 0
  while (head < most && before[head] === after[head]) head++
  let tail = 0
  while (tail < most - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++
  const oldEnd = before.length - tail
  const newEnd = after.length - tail
  const delta = after.length - before.length
  return marks
    .map((mark) => ({
      ...mark,
      from: mark.from < head ? mark.from : mark.from >= oldEnd ? mark.from + delta : newEnd,
      to: mark.to <= head ? mark.to : mark.to >= oldEnd ? mark.to + delta : head,
    }))
    .filter((mark) => mark.to > mark.from)
}

export function sliceMarks(marks: Mark[], from: number, to: number): Mark[] {
  return marks
    .map((mark) => ({ ...mark, from: Math.max(mark.from, from) - from, to: Math.min(mark.to, to) - from }))
    .filter((mark) => mark.to > mark.from)
}

export const joinMarks = (first: Mark[], second: Mark[], at: number) => [
  ...first,
  ...second.map((mark) => ({ ...mark, from: mark.from + at, to: mark.to + at })),
]

/** Bold and italic switch off when the whole range already has them. */
export function toggleMark(marks: Mark[], added: Mark): Mark[] {
  const covered =
    added.type !== "link" &&
    marks.some((m) => m.type === added.type && m.from <= added.from && m.to >= added.to)
  let { from, to } = added
  const rest = marks.flatMap((mark) => {
    // Bold beside bold becomes one stretch; two links stay two.
    const touches = added.type !== "link" && !covered ? mark.to >= added.from && mark.from <= added.to : mark.to > added.from && mark.from < added.to
    if (mark.type !== added.type || !touches) return [mark]
    if (!covered && added.type !== "link") {
      from = Math.min(from, mark.from)
      to = Math.max(to, mark.to)
      return []
    }
    return [
      { ...mark, to: added.from },
      { ...mark, from: added.to },
    ].filter((piece) => piece.to > piece.from)
  })
  return (covered ? rest : [...rest, { ...added, from, to }]).sort((a, b) => a.from - b.from)
}

export type Segment = { text: string; bold: boolean; italic: boolean; href: string | null }

export function segments(text: string, marks: Mark[]): Segment[] {
  const cuts = new Set([0, text.length])
  for (const mark of marks) {
    cuts.add(Math.max(0, Math.min(mark.from, text.length)))
    cuts.add(Math.max(0, Math.min(mark.to, text.length)))
  }
  const points = [...cuts].sort((a, b) => a - b)
  return points.slice(1).map((end, i) => {
    const start = points[i]
    const here = marks.filter((m) => m.from <= start && m.to >= end)
    const link = here.find((m) => m.type === "link")
    return {
      text: text.slice(start, end),
      bold: here.some((m) => m.type === "bold"),
      italic: here.some((m) => m.type === "italic"),
      href: link?.type === "link" ? safeHref(link.href) : null,
    }
  })
}

/** Pasted text as paragraphs: one for each line that says something. */
export const paragraphs = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)

export const contentOf = ({ title, slug, summary, cover, blocks }: ArticleContent) =>
  JSON.stringify([
    title,
    slug,
    summary,
    cover && [cover.url, cover.alt],
    // Listed field by field: a server may return the same data in another key order.
    blocks.map((b) => [
      b.id,
      b.type,
      "text" in b ? b.text : "",
      "marks" in b ? b.marks.map((m) => [m.type, m.from, m.to, m.type === "link" ? m.href : ""]) : [],
      b.type === "image" ? [b.url, b.alt] : [],
    ]),
  ])

export const toContent = ({ title, slug, summary, cover, blocks }: ArticleContent): ArticleContent => ({
  title,
  slug,
  summary,
  cover,
  blocks,
})

export function newBlock(type: ArticleBlock["type"], id = newKey()): ArticleBlock {
  if (type === "image") return { id, type, url: "", alt: "" }
  if (type === "divider") return { id, type }
  if (type === "code") return { id, type, text: "" }
  return { id, type, text: "", marks: [] }
}

/** Minutes the zone is ahead of UTC at that instant, as milliseconds. */
function offset(instant: number, timeZone: string) {
  return Date.parse(`${wallTime(instant, timeZone)}Z`) - Math.floor(instant / 60000) * 60000
}

/** The clock on the wall in that zone, as a datetime-local value. */
export function wallTime(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instant)
  const part = (type: string) => parts.find((p) => p.type === type)?.value
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`
}

/** A wall time in a named zone as an instant; null when the clocks skip over it. */
export function zonedInstant(wall: string, timeZone: string): number | null {
  const guess = Date.parse(`${wall}Z`)
  if (Number.isNaN(guess)) return null
  const day = 86400000
  // The zone's offset on either side of any change that day.
  const found = [-day, day]
    .map((around) => guess - offset(guess + around, timeZone))
    .filter((instant) => wallTime(instant, timeZone) === wall)
  return found.length ? Math.min(...found) : null
}

export function formatInstant(value: string | number, lang: string, timeZone: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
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
