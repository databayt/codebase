import type { TeamMember } from "./types"

export const normalEmail = (value: string) => value.trim().toLowerCase()

const BETWEEN = new Set([" ", "\t", "\r", "\n", ",", ";", "،", "؛", "<", ">"])

/** Splits a pasted list. A plain loop, so a huge paste stays quick. */
export function splitEmails(text: string) {
  const found: string[] = []
  const seen = new Set<string>()
  let start = 0
  for (let i = 0; i <= text.length; i++) {
    if (i < text.length && !BETWEEN.has(text[i])) continue
    const word = text.slice(start, i)
    start = i + 1
    if (word && !seen.has(normalEmail(word))) {
      seen.add(normalEmail(word))
      found.push(word)
    }
  }
  return found
}

/** A loose shape check. Your server decides. */
export function looksLikeEmail(value: string) {
  const at = value.indexOf("@")
  const dot = value.lastIndexOf(".")
  return (
    value.length <= 254 &&
    at > 0 &&
    at === value.lastIndexOf("@") &&
    dot > at + 1 &&
    dot < value.length - 1
  )
}

/** Folds case, accents, Arabic marks and letter forms, and Arabic digits. */
export const fold = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf))
    .toLowerCase()

export function matches(member: TeamMember, query: string) {
  const wanted = fold(query.trim())
  return !wanted || fold(member.name).includes(wanted) || fold(member.email).includes(wanted)
}

// randomUUID is missing on plain http, such as a laptop on a local network.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("")
}

export const fill = (text: string, key: string, value: string | number) =>
  text.split(`{${key}}`).join(String(value))
