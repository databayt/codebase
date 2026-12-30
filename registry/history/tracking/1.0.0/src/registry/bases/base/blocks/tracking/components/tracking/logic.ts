import type { Snapshot } from "./types"

/** The link if it is an absolute http, https or mailto address, or a phone number where allowed. */
export function safeHref(href: string | undefined, phone = false) {
  // Digits and the usual marks only, so nothing but a number is ever dialled.
  if (phone && href && /^tel:\+?[0-9 ().-]{2,30}$/i.test(href)) return href
  if (!href || href.length > 2000) return null
  try {
    const url = new URL(href)
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

/** Trims, and writes Arabic digits as Latin ones, so a code matches however it was typed. */
export function cleanCode(code: string) {
  let out = ""
  for (const char of code.trim()) {
    const point = char.charCodeAt(0)
    if (point >= 0x660 && point <= 0x669) out += point - 0x660
    else if (point >= 0x6f0 && point <= 0x6f9) out += point - 0x6f0
    else out += char
  }
  return out
}

/** A higher version wins. The same version wins only when read later. */
export const isNewer = (next: Snapshot, seen: Snapshot) =>
  next.item.version > seen.item.version ||
  (next.item.version === seen.item.version && Date.parse(next.serverNow) > Date.parse(seen.serverNow))

// randomUUID is missing on plain http.
export const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

/** Times in the given zone. A zone the browser does not know falls back to UTC, and says so. */
export function zoneTime(lang: string, timeZone: string) {
  const locale = lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en-GB"
  const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }
  let zone = timeZone
  try {
    new Intl.DateTimeFormat(locale, { timeZone })
  } catch {
    zone = "UTC"
  }
  const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone })
  const named = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "long" })
  const valid = (at: string) => !Number.isNaN(Date.parse(at))
  return {
    zone: named.formatToParts(0).find((part) => part.type === "timeZoneName")?.value ?? zone,
    at: (at: string) => (valid(at) ? format.format(new Date(at)) : ""),
    range: (from: string, to: string) =>
      valid(from) && valid(to) && Date.parse(from) <= Date.parse(to) ? format.formatRange(new Date(from), new Date(to)) : "",
  }
}

export function ago(seconds: number, lang: string) {
  const relative = new Intl.RelativeTimeFormat(lang === "ar" ? "ar-u-nu-arab" : "en-GB", { numeric: "auto" })
  if (seconds < 60) return relative.format(0, "second")
  if (seconds < 3600) return relative.format(-Math.floor(seconds / 60), "minute")
  if (seconds < 86400) return relative.format(-Math.floor(seconds / 3600), "hour")
  return relative.format(-Math.floor(seconds / 86400), "day")
}
