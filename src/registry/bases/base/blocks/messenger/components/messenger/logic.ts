import type { Failure, Message, OutgoingMessage } from "./types"

/** A call that throws counts as a refusal. */
export async function settle<T extends { ok: boolean }>(
  job: () => Promise<T>
): Promise<T | Failure> {
  try {
    return await job()
  } catch {
    return { ok: false }
  }
}

export type Pending = {
  draft: OutgoingMessage
  state: "sending" | "sent" | "failed"
  sentAt: string
  serverId?: string
  error?: string
}

export type Row = Message & { key: string; pending?: Pending }

/** True once the app's own list holds the message this entry stands for. */
export function echoed(entry: Pending, messages: Message[]) {
  return messages.some(
    (m) => m.clientId === entry.draft.clientId || m.id === entry.serverId
  )
}

/**
 * The app's messages, then whatever has not come back through props yet.
 * Nothing is ever copied into the app's list, so an echo cannot show twice,
 * whether it lands before or after the send answers.
 */
export function threadRows(
  messages: Message[],
  outbox: Pending[],
  conversationId: string,
  me: string
): Row[] {
  const own = messages.filter((m) => m.conversationId === conversationId)
  const rows: Row[] = own.map((m) => ({ ...m, key: m.clientId ?? m.id }))
  for (const entry of outbox) {
    const { draft } = entry
    if (draft.conversationId !== conversationId || echoed(entry, own)) continue
    rows.push({
      ...draft,
      key: draft.clientId,
      id: entry.serverId ?? draft.clientId,
      senderId: me,
      sentAt: entry.sentAt,
      pending: entry,
    })
  }
  return rows
}

// Characters that reorder text on screen can make an address read as another one.
const REORDERING = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/
const PREFIXES = ["http", "https"].map((scheme) => `${scheme}://`)

/** The address when it is a web link, else null. */
export function safeHref(text: string): string | null {
  const lower = text.slice(0, 8).toLowerCase()
  if (text.length > 2000 || REORDERING.test(text)) return null
  if (!PREFIXES.some((prefix) => lower.startsWith(prefix))) return null
  try {
    return new URL(text).href
  } catch {
    return null
  }
}

/** The address of a stored file: a web link or a path on this site, else null. */
export function fileHref(url: string): string | null {
  // Browsers drop control characters, so "/<tab>/site" would leave this site.
  const local = /^\/(?![/\\])/.test(url) && !/[\u0000-\u001F\\]/.test(url)
  return local && !REORDERING.test(url) ? url : safeHref(url)
}

const OPENING = "([{'«"
const CLOSING = ")]}'».,;:!?،؛؟"

export type TextPart = { text: string; href?: string }

/** Plain text in runs, the web addresses marked. Loops, so no input can stall it. */
export function linkParts(body: string): TextPart[] {
  const parts: TextPart[] = []
  let plain = ""
  for (const token of body.split(/(\s+|[<>"])/)) {
    let from = 0
    let to = token.length
    while (from < to && OPENING.includes(token[from])) from++
    while (to > from && CLOSING.includes(token[to - 1])) to--
    const core = token.slice(from, to)
    const href = safeHref(core)
    if (!href) {
      plain += token
      continue
    }
    parts.push({ text: plain + token.slice(0, from) }, { text: core, href })
    plain = token.slice(to)
  }
  parts.push({ text: plain })
  return parts.filter((part) => part.text)
}

/** Lower case, without the marks and letter shapes people skip when typing Arabic. */
export function fold(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
}

/** Day key, day label and clock time in one time zone. A bad date gives blanks. */
export function formatter(lang: "en" | "ar", timeZone: string) {
  const make = (locale: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone, ...options })
  const key = make("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" })
  const day = make(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  const time = make(lang, { hour: "numeric", minute: "2-digit" })
  const short = make(lang, { day: "numeric", month: "short" })
  const run = (format: Intl.DateTimeFormat) => (iso?: string) => {
    const date = new Date(iso ?? "")
    return Number.isNaN(date.getTime()) ? "" : format.format(date)
  }
  return { key: run(key), day: run(day), time: run(time), short: run(short) }
}
