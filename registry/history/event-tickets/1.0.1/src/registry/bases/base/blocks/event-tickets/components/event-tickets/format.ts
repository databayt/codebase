const localeOf = (lang: string) => (lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en")

/** The date and both times of an event as one zone reads them. */
export function formatWhen(startsAt: string, endsAt: string, lang: string, timeZone: string) {
  const format = new Intl.DateTimeFormat(localeOf(lang), {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  })
  return format.formatRange(new Date(startsAt), new Date(endsAt))
}

export const formatMoment = (instant: string, lang: string, timeZone: string) =>
  new Intl.DateTimeFormat(localeOf(lang), {
    timeZone,
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(Date.parse(instant))

const wall = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(Date.parse(instant))

/** True when the two zones show another clock at either end of the event. */
export const zonesDiffer = (startsAt: string, endsAt: string, a: string, b: string) =>
  wall(startsAt, a) !== wall(startsAt, b) || wall(endsAt, a) !== wall(endsAt, b)

export function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

const currencyFormat = (currency: string, lang: string) =>
  new Intl.NumberFormat(localeOf(lang), { style: "currency", currency })

// Arabic formatting puts invisible marks around a Latin symbol, which show as "$US 20.00".
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || /\p{Script=Arabic}/u.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export function formatMoney(minor: number, currency: string, lang: string) {
  const format = currencyFormat(currency, lang)
  return inOrder(format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)), lang)
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
