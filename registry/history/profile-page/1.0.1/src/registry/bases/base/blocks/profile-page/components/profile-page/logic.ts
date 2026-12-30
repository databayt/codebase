import type { Part, Profile, Viewer, Visibility } from "./types"

/** The one rule for who sees what. Anything unknown is hidden. */
export const visibleTo = (visibility: Visibility, viewer: Viewer) =>
  viewer === "owner" || visibility === "public" || (visibility === "members" && viewer === "member")

export function isEmpty(part: Part) {
  if (part.kind === "text") return !part.text.trim()
  if (part.kind === "entries") return !part.entries.length
  if (part.kind === "tags") return !part.tags.some((t) => t.trim())
  if (part.kind === "files") return !part.files.length
  return false
}

/** What gets sent: trimmed, without blank rows, keys always in one order. */
export function clean(part: Part): Part {
  const { id, version } = part
  if (part.kind === "header")
    return {
      id,
      version,
      kind: "header",
      name: part.name.trim(),
      headline: part.headline.trim(),
      photoUrl: part.photoUrl || undefined,
      links: part.links.map((l) => ({ id: l.id, label: l.label.trim(), url: l.url.trim() })).filter((l) => l.url),
      linksVisibility: part.linksVisibility,
    }
  const base = { id, version, title: part.title, visibility: part.visibility }
  if (part.kind === "text") return { ...base, kind: "text", text: part.text.trim() }
  if (part.kind === "tags") return { ...base, kind: "tags", tags: [...new Set(part.tags.map((t) => t.trim()).filter(Boolean))] }
  if (part.kind === "files") return { ...base, kind: "files", files: part.files.map((f) => ({ id: f.id, name: f.name, url: f.url })) }
  const entries = part.entries
    .map((e) => ({ id: e.id, title: e.title.trim(), place: e.place.trim(), period: e.period.trim(), text: e.text.trim() }))
    .filter((e) => e.title || e.place || e.period || e.text)
  return { ...base, kind: "entries", entries }
}

export const sameContent = (a: Part, b: Part) => JSON.stringify({ ...clean(a), version: 0 }) === JSON.stringify({ ...clean(b), version: 0 })

/** What is still empty, for the owner only. */
export function completeness({ header, sections }: Profile) {
  const items = [
    { id: header.id, name: "photo" as const, done: !!header.photoUrl },
    { id: header.id, name: "headline" as const, done: !!header.headline.trim() },
    { id: header.id, name: "links" as const, done: header.links.length > 0 },
    ...sections.map((s) => ({ id: s.id, name: s.title, done: !isEmpty(s) })),
  ]
  return { done: items.filter((i) => i.done).length, total: items.length, next: items.find((i) => !i.done) }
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

/** A picture address: the same rules, plus an inline bitmap. */
export function safeImage(url: string) {
  if (["png", "jpeg", "webp", "gif"].some((type) => url.startsWith(`data:image/${type};base64,`))) return url
  const href = safeHref(url)
  return href && !href.startsWith("mailto:") ? href : null
}

export function checkFile(file: { name: string; size: number }, purpose: "photo" | "file"): "badPhoto" | "badFile" | null {
  const photo = purpose === "photo"
  if (!file.size || file.size > (photo ? 5_000_000 : 10_000_000)) return photo ? "badPhoto" : "badFile"
  const extension = file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase()
  return photo && !["png", "jpg", "jpeg", "webp"].includes(extension) ? "badPhoto" : null
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
