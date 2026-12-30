const localeOf = (lang: string) => (lang === "ar" ? "ar-u-nu-latn" : "en")

const currencyFormat = (currency: string, lang: string) =>
  new Intl.NumberFormat(localeOf(lang), { style: "currency", currency })

export const currencyDigits = (currency: string) =>
  currencyFormat(currency, "en").resolvedOptions().maximumFractionDigits ?? 2

/**
 * Arabic formatting puts invisible marks around a Latin symbol, which show as
 * "$US 20.00". Without them, and isolated, it reads "20.00 US$" anywhere.
 */
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || /\p{Script=Arabic}/u.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export const formatMoney = (minor: number, currency: string, lang: string) =>
  inOrder(currencyFormat(currency, lang).format(minor / 10 ** currencyDigits(currency)), lang)

/** Typed digits as whole minor units, or null. Arabic and Persian digits count. No floating point. */
export function parseAmount(raw: string, places: number) {
  const text = raw.trim()
  if (!text || text.length > 20) return null
  // "1,250" is 1250 to some and 1.25 to others: ask again, do not guess.
  if (/^(?![0٠۰]*,)\p{Nd}+,\p{Nd}{3}$/u.test(text)) return null
  let whole = ""
  let fraction: string | null = null
  for (const char of text) {
    const code = char.charCodeAt(0)
    let digit = -1
    if (code >= 48 && code <= 57) digit = code - 48
    else if (code >= 0x660 && code <= 0x669) digit = code - 0x660
    else if (code >= 0x6f0 && code <= 0x6f9) digit = code - 0x6f0
    if (digit >= 0) {
      if (fraction === null) whole += digit
      else fraction += digit
    } else if (places && (char === "." || char === "," || char === "٫") && fraction === null) {
      fraction = ""
    } else return null
  }
  if (whole.length > 9 || (fraction ?? "").length > places || (!whole && !fraction)) return null
  return Number(whole + (fraction ?? "").padEnd(places, "0"))
}

/** The reverse of `parseAmount`. */
export function amountText(minor: number, places: number) {
  const digits = String(minor).padStart(places + 1, "0")
  return places ? `${digits.slice(0, -places)}.${digits.slice(-places)}` : digits
}

/** A plain day has no time zone, so it is formatted as the UTC day it names. */
export function formatDay(day: string, lang: string) {
  const date = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return day
  return new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "medium", timeZone: "UTC" }).format(date)
}

/** Today's date where `timeZone` is. */
export function todayIn(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const part = (type: string) => parts.find((p) => p.type === type)?.value
  return `${part("year")}-${part("month")}-${part("day")}`
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
