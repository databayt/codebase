import type { BookBlock } from "./types"

/** Letters written several ways, each to one of them. */
const SAME: Record<string, string> = {
  أ: "ا", إ: "ا", آ: "ا", ٱ: "ا", ة: "ه", ى: "ي", ؤ: "و", ئ: "ي", ک: "ك", ی: "ي",
}

/** Vowel marks, the dagger alif, Quranic marks, the stretching line and invisible controls. */
function ignored(code: number) {
  return (
    (code >= 0x064b && code <= 0x065f) ||
    (code >= 0x0610 && code <= 0x061a) ||
    (code >= 0x06d6 && code <= 0x06ed) ||
    (code >= 0x0300 && code <= 0x036f) ||
    (code >= 0x200b && code <= 0x200f) ||
    code === 0x0640 ||
    code === 0x0670 ||
    code === 0xfeff
  )
}

/** The text as searched, and for each of its characters where it came from. */
export function fold(text: string) {
  let out = ""
  const from: number[] = []
  const to: number[] = []
  let at = 0
  let gap = false
  for (const char of text) {
    const start = at
    at += char.length
    if (char.trim() === "") {
      gap = out !== ""
      continue
    }
    // Decomposed, so an accented letter written either way is found.
    for (const part of char.normalize("NFKD")) {
      const code = part.codePointAt(0)!
      if (ignored(code)) {
        // A mark belongs to the letter before it.
        if (to.length && !gap) to[to.length - 1] = at
        continue
      }
      const digit = code >= 0x0660 && code <= 0x0669 ? code - 0x0660 : code >= 0x06f0 && code <= 0x06f9 ? code - 0x06f0 : -1
      const letter = digit >= 0 ? String(digit) : (SAME[part] ?? part.toLowerCase())
      if (gap) {
        out += " "
        from.push(start)
        to.push(start)
        gap = false
      }
      for (let i = 0; i < letter.length; i++) {
        out += letter[i]
        from.push(start)
        to.push(at)
      }
    }
  }
  return { text: out, from, to }
}

export type Range = { start: number; end: number }

export function find(text: string, query: string, limit = 50): Range[] {
  const needle = fold(query).text
  if (needle.length < 2) return []
  const hay = fold(text)
  const found: Range[] = []
  for (let at = hay.text.indexOf(needle); at >= 0 && found.length < limit; at = hay.text.indexOf(needle, at + needle.length)) {
    found.push({ start: hay.from[at], end: hay.to[at + needle.length - 1] })
  }
  return found
}

/** Cuts a text at every range edge, saying which ranges cover each piece. */
export function segments<T extends Range>(text: string, ranges: T[]) {
  const inside = (n: number) => Math.max(0, Math.min(text.length, Math.trunc(n) || 0))
  const good = ranges
    .map((r) => ({ range: r, start: inside(r.start), end: inside(r.end) }))
    .filter((r) => r.end > r.start)
  const edges = [...new Set([0, text.length, ...good.flatMap((r) => [r.start, r.end])])].sort((a, b) => a - b)
  return edges.slice(1).map((end, i) => ({
    start: edges[i],
    text: text.slice(edges[i], end),
    in: good.filter((r) => r.start <= edges[i] && r.end >= end).map((r) => r.range),
  }))
}

/** The pieces of a block that hold text, with the list item number where there is one. */
export function textsOf(block: BookBlock): { text: string; item?: number }[] {
  if (block.type === "list") return block.items.map((text, item) => ({ text, item }))
  if (block.type === "image") return block.caption ? [{ text: block.caption }] : []
  return [{ text: block.text }]
}

export const directionOf = (lang: string) =>
  ["ar", "fa", "he", "ur", "ps", "ckb", "yi"].includes(lang.split("-")[0].toLowerCase()) ? "rtl" : "ltr"

// Built from names, so a script address can never pass.
const SAFE = ["http", "https", "blob"].map((s) => `${s}:`)

export function safeImage(src: string) {
  if (src.startsWith("data:image/")) return src
  try {
    return SAFE.includes(new URL(src).protocol) ? src : null
  } catch {
    // A plain path has nothing to resolve against here.
    return src.includes(":") || src.startsWith("//") ? null : src
  }
}

// randomUUID is missing on plain http.
export const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")
