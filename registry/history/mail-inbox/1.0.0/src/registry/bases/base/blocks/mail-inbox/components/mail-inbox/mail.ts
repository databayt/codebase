export type MailAddress = { name?: string; email: string }

export type MailFolder = { id: string; name: string; unread?: number }

export type MailSummary = {
  id: string
  from: MailAddress
  to: MailAddress[]
  subject: string
  /** A short piece of the body, as plain text. */
  snippet: string
  /** ISO instant. */
  date: string
  unread?: boolean
}

export type MailMessage = MailSummary & {
  cc?: MailAddress[]
  /** Plain text. HTML is shown as typed, never rendered. */
  body: string
}

export type OutgoingMail = {
  to: string[]
  cc: string[]
  subject: string
  body: string
  /** The message being answered, so your server can thread it. */
  replyTo?: string
  /** The message being forwarded, so your server can attach its files. */
  forwardOf?: string
}

export type MailDraft = {
  to: string
  cc: string
  subject: string
  body: string
  replyTo?: string
  forwardOf?: string
}

export const EMPTY_DRAFT: MailDraft = { to: "", cc: "", subject: "", body: "" }

const LINKABLE = ["http", "https", "mailto"].map((scheme) => `${scheme}:`)
// Characters that reorder text on screen can make an address read as another one.
const REORDERING = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/

/** The address when it is safe to open, else null. */
export function safeHref(text: string): string | null {
  if (REORDERING.test(text)) return null
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return null
  }
  if (!LINKABLE.includes(url.protocol)) return null
  if (url.protocol !== "mailto:" && !text.slice(url.protocol.length).startsWith("//")) return null
  return url.href
}

const OPENING = "([{'«"
const CLOSING = ")]}'».,;:!?،؛؟"

export type BodyPart = { text: string; href?: string }

/** Splits plain text into runs, marking the ones that may become links. */
export function linkParts(body: string): BodyPart[] {
  const parts: BodyPart[] = []
  let plain = ""
  for (const token of body.split(/(\s+|[<>"])/)) {
    // Brackets before and punctuation after are part of the sentence.
    // Loops, not a regular expression: a long run of dots would make one hang the page.
    let from = 0
    let to = token.length
    while (from < to && OPENING.includes(token[from])) from++
    while (to > from && CLOSING.includes(token[to - 1])) to--
    const core = token.slice(from, to)
    const href = core.includes(":") ? safeHref(core) : null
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

const ADDRESS = /^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[^\s@<>()",;:\\]+$/

/** Reads "a@b.example, Name <c@d.example>". `bad` holds what isn't an address. */
export function parseRecipients(text: string) {
  const good: string[] = []
  const bad: string[] = []
  for (const piece of text.split(/[,;\n،؛]+/)) {
    const trimmed = piece.trim()
    if (!trimmed) continue
    const email = (/<([^<>]*)>\s*$/.exec(trimmed)?.[1] ?? trimmed).trim()
    if (!ADDRESS.test(email)) bad.push(trimmed)
    else if (!good.some((other) => other.toLowerCase() === email.toLowerCase())) good.push(email)
  }
  return { good, bad }
}

const prefixed = (subject: string, prefix: string, already: RegExp) =>
  already.test(subject.trim()) ? subject.trim() : `${prefix} ${subject.trim()}`.trim()

export function replyDraft(
  message: MailMessage,
  options: { all?: boolean; me?: string; heading: string }
): MailDraft {
  const me = options.me?.toLowerCase()
  const notMe = (a: MailAddress) => a.email.toLowerCase() !== me
  // Answering something I sent goes to the people I sent it to.
  const mine = !notMe(message.from)
  const to = mine ? message.to : [message.from, ...(options.all ? message.to.filter(notMe) : [])]
  const unique = [...new Set(to.map((a) => a.email))]
  const cc = options.all
    ? (message.cc ?? []).filter((a) => notMe(a) && !unique.includes(a.email)).map((a) => a.email)
    : []
  const quoted = message.body.split("\n").map((line) => `> ${line}`).join("\n")
  return {
    to: unique.join(", "),
    cc: cc.join(", "),
    subject: prefixed(message.subject, "Re:", /^re\s*:/i),
    body: `\n\n${options.heading}\n${quoted}`,
    replyTo: message.id,
  }
}

export function forwardDraft(message: MailMessage, header: string[]): MailDraft {
  return {
    ...EMPTY_DRAFT,
    subject: prefixed(message.subject, "Fwd:", /^fwd?\s*:/i),
    body: `\n\n${header.join("\n")}\n\n${message.body}`,
    forwardOf: message.id,
  }
}
