import type { ContactPoint, DirectoryEntry, DirectoryFields } from "./types"

/** Arabic and Persian digits as 0-9; -1 for anything else. */
function digitOf(char: string) {
  const code = char.charCodeAt(0)
  for (const zero of [48, 0x660, 0x6f0]) if (code >= zero && code <= zero + 9) return code - zero
  return -1
}

const digitsOf = (value: string) =>
  Array.from(value, digitOf)
    .filter((digit) => digit >= 0)
    .join("")

/** The digits of a number, with `+` when it is international (`+` or `00`). */
export function phoneKey(value: string) {
  let digits = ""
  let plus = false
  for (const char of value) {
    const digit = digitOf(char)
    if (digit >= 0) digits += digit
    else if (char === "+" && !digits) plus = true
  }
  if (!plus && digits.startsWith("00")) {
    plus = true
    digits = digits.slice(2)
  }
  return digits ? (plus ? "+" : "") + digits : ""
}

export const emailKey = (value: string) => value.trim().toLowerCase()

/** A link only for something that reads as a number: no words, three digits or more. */
export function telHref(value: string) {
  for (const char of value) if (digitOf(char) < 0 && !" +-().\u00a0".includes(char)) return null
  const key = phoneKey(value)
  return key.length >= 3 ? `tel:${key}` : null
}

export function mailHref(value: string) {
  const address = value.trim()
  const parts = address.split("@")
  if (parts.length !== 2 || !parts[0] || !parts[1] || address.length > 254) return null
  for (const char of address) if (" \t\r\n<>()[]\\,;:\"?&#/%".includes(char)) return null
  return `mailto:${encodeURIComponent(parts[0])}@${encodeURIComponent(parts[1])}`
}

/** For searching: no case, accents or vowel marks, and one form of each alike Arabic letter. */
export function fold(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\p{M}\u0640]/gu, "")
    .replace(/\u0649/g, "\u064a")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0671/g, "\u0627")
    .toLowerCase()
}

/** The heading a name goes under: its first letter, or `#`. */
export function letterOf(name: string) {
  // Decomposing turns an alef with hamza into a bare alef and a mark.
  const first = Array.from(fold(name.trim()))[0] ?? ""
  return /\p{L}/u.test(first) ? first.toUpperCase() : "#"
}

export function groupByLetter(entries: DirectoryEntry[], lang: string) {
  const collator = new Intl.Collator(lang, { numeric: true, sensitivity: "base" })
  const groups = new Map<string, DirectoryEntry[]>()
  for (const entry of [...entries].sort((a, b) => collator.compare(a.name.trim(), b.name.trim()))) {
    const letter = letterOf(entry.name)
    const group = groups.get(letter)
    if (group) group.push(entry)
    else groups.set(letter, [entry])
  }
  return [...groups].sort(([a], [b]) => Number(a === "#") - Number(b === "#") || collator.compare(a, b))
}

export function matches(entry: DirectoryEntry, query: string) {
  const needle = fold(query.trim())
  if (!needle) return true
  const text = [entry.name, entry.organisation, ...entry.tags, ...entry.emails.map((e) => e.value)]
  if (text.some((value) => fold(value).includes(needle))) return true
  // A number is found however it was spaced, written either way abroad.
  const digits = digitsOf(query)
  return (
    digits.length >= 3 &&
    telHref(query) !== null &&
    entry.phones.some(
      (phone) =>
        digitsOf(phone.value).includes(digits) || phoneKey(phone.value).includes(phoneKey(query))
    )
  )
}

export type Duplicate = { entry: DirectoryEntry; value: string }

/** Records that already hold one of these numbers or addresses. */
export function findDuplicates(fields: DirectoryFields, entries: DirectoryEntry[], self?: string) {
  const phones = new Set(fields.phones.map((p) => phoneKey(p.value)).filter((k) => k.length >= 5))
  const emails = new Set(fields.emails.map((e) => emailKey(e.value)).filter(Boolean))
  const found: Duplicate[] = []
  for (const entry of entries) {
    if (entry.id === self) continue
    const hit =
      entry.phones.find((p) => phones.has(phoneKey(p.value))) ??
      entry.emails.find((e) => emails.has(emailKey(e.value)))
    if (hit) found.push({ entry, value: hit.value })
  }
  return found
}

export function splitTags(value: string) {
  const tags: string[] = []
  let tag = ""
  for (const char of `${value},`) {
    if (!",;\n\u060c\u061b".includes(char)) {
      tag += char
      continue
    }
    const clean = tag.trim()
    if (clean && !tags.includes(clean)) tags.push(clean)
    tag = ""
  }
  return tags
}

/** What the form holds: tags stay as typed until saving. */
export type Draft = Omit<DirectoryFields, "tags"> & { tags: string }

export const emptyDraft = (kind: string): Draft => ({
  name: "",
  kind,
  phones: [{ label: "", value: "" }],
  emails: [{ label: "", value: "" }],
  organisation: "",
  address: "",
  tags: "",
  note: "",
})

export function toDraft(entry: DirectoryEntry): Draft {
  const rows = (points: ContactPoint[]) => (points.length ? points : [{ label: "", value: "" }])
  return {
    name: entry.name,
    kind: entry.kind,
    phones: rows(entry.phones),
    emails: rows(entry.emails),
    organisation: entry.organisation,
    address: entry.address,
    tags: entry.tags.join(", "),
    note: entry.note,
  }
}

export function toFields(draft: Draft): DirectoryFields {
  const rows = (points: ContactPoint[]) =>
    points
      .map((p) => ({ label: p.label.trim(), value: p.value.trim() }))
      .filter((p) => p.value)
  return {
    name: draft.name.trim(),
    kind: draft.kind,
    phones: rows(draft.phones),
    emails: rows(draft.emails),
    organisation: draft.organisation.trim(),
    address: draft.address.trim(),
    tags: splitTags(draft.tags),
    note: draft.note.trim(),
  }
}

export const DRAFT_KEYS = Object.keys(emptyDraft("")) as (keyof Draft)[]

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Takes over what changed elsewhere. A field the user also changed stays theirs
 * and is named in `clashes`.
 */
export function mergeDraft(mine: Draft, base: Draft, theirs: Draft) {
  const draft: Record<string, unknown> = { ...mine }
  const clashes: (keyof Draft)[] = []
  for (const key of DRAFT_KEYS) {
    if (same(theirs[key], base[key])) continue
    if (same(mine[key], base[key])) draft[key] = theirs[key]
    else if (!same(mine[key], theirs[key])) clashes.push(key)
  }
  return { draft: draft as Draft, clashes }
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
