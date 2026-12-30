import type { NotificationItem } from "./types"

/** A path on this site, or a full http(s) address. Anything else is not linked. */
export function safeHref(href: string | undefined) {
  if (!href) return null
  for (let i = 0; i < href.length; i++) {
    const at = href.charCodeAt(i)
    // Browsers drop tabs and newlines and read "\" as "/", which can turn a path into another host.
    if (at < 0x20 || at === 0x7f || href[i] === "\\") return null
  }
  if (href.startsWith("/")) return href.startsWith("//") ? null : href
  const colon = href.indexOf(":")
  const scheme = href.slice(0, colon).toLowerCase()
  return (scheme === "http" || scheme === "https") && href.startsWith("//", colon + 1) ? href : null
}

export const time = (item: NotificationItem) => Date.parse(item.createdAt) || 0

/** `YYYY-MM-DD` of an instant in a zone. */
export function dayKey(at: number, timeZone?: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at)
  const part = (type: string) => parts.find((p) => p.type === type)!.value
  return `${part("year")}-${part("month")}-${part("day")}`
}

export const dayBefore = (key: string) =>
  new Date(Date.parse(`${key}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)

/**
 * A fresh first page laid over what is already on screen. Older pages stay, and so
 * does anything `keep` asks for. Without a cursor the fresh page is the whole list.
 */
export function mergePage(
  old: NotificationItem[],
  fresh: NotificationItem[],
  more: boolean,
  keep: (item: NotificationItem) => boolean
) {
  const ids = new Set(fresh.map((item) => item.id))
  const oldest = Math.min(...fresh.map(time))
  const kept = old.filter((item) => !ids.has(item.id) && ((more && time(item) < oldest) || keep(item)))
  return [...fresh, ...kept].sort((a, b) => time(b) - time(a))
}
