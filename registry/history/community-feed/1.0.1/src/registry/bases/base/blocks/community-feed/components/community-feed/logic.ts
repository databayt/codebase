import type { Failure } from "./types"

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

export const newKey = () =>
  `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** The same key while the content is the same, so a retry creates nothing twice. */
export function keyFor(held: { current: { key: string; body: string } | null }, body: string) {
  if (held.current?.body !== body) held.current = { key: newKey(), body }
  return held.current.key
}

// Characters that reorder text on screen can make an address read as another one.
const REORDERING = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/
const WEB = ["http", "https"].map((scheme) => `${scheme}://`)

const startsWith = (text: string, prefixes: string[]) => {
  const head = text.slice(0, 16).toLowerCase()
  return prefixes.some((prefix) => head.startsWith(prefix))
}

/** The address when it is a web link, else null. */
export function safeHref(text: string): string | null {
  if (text.length > 2000 || REORDERING.test(text) || !startsWith(text, WEB)) return null
  try {
    return new URL(text).href
  } catch {
    return null
  }
}

/** Web pictures, same-site paths, blobs and inline pictures only. */
export function safeImage(url: string) {
  // Browsers drop control characters, so "/<tab>/site" would leave this site.
  const local = /^\/(?![/\\])/.test(url) && !/[\u0000-\u001F\\]/.test(url)
  return local || startsWith(url, [...WEB, "blob:", "data:image/"]) ? url : null
}

const OPENING = "([{'«"
const CLOSING = ")]}'».,;:!?،؛؟"

/** Plain text in runs, the web addresses marked. Loops, so no input can stall it. */
export function linkParts(body: string) {
  const parts: { text: string; href?: string }[] = []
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

export function formatter(lang: "en" | "ar", timeZone: string) {
  const format = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short", timeZone })
  return (iso: string) => {
    const date = new Date(iso)
    return Number.isNaN(date.getTime()) ? "" : format.format(date)
  }
}
