export type ExpenseCategory = {
  id: string
  name: string
  /** A monthly limit in minor units. Left out, there is none. */
  budget?: number
}
export type Receipt = { name: string; url: string }
export type Expense = {
  id: string
  /** Whole minor units of the currency. */
  amount: number
  categoryId: string
  /** A plain day, YYYY-MM-DD. It is never turned into an instant. */
  date: string
  note: string
  receipt?: Receipt | null
}

export const MAX_FILE_BYTES = 10 * 1024 * 1024

/**
 * A typed amount as whole minor units, or null. Arabic and Persian digits
 * count. It is built from the digits, never from a floating point number.
 */
export function parseAmount(raw: string, places: number) {
  const text = raw.trim()
  if (!text || text.length > 24) return null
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
    } else if ((char === "." || char === "," || char === "٫") && fraction === null && places > 0) {
      fraction = ""
    } else return null
  }
  if (whole.length > 9 || (fraction ?? "").length > places) return null
  if (!whole && !fraction) return null
  return Number(whole + (fraction ?? "").padEnd(places, "0"))
}

export function amountText(minor: number, places: number) {
  const digits = String(minor).padStart(places + 1, "0")
  return places ? `${digits.slice(0, -places)}.${digits.slice(-places)}` : digits
}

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

export function shiftMonth(month: string, by: number) {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by
  return `${String(Math.floor(index / 12)).padStart(4, "0")}-${String((index % 12) + 1).padStart(2, "0")}`
}

// A plain day is formatted as the UTC day it names, so no time zone can move it.
function format(day: string, lang: string, options: Intl.DateTimeFormatOptions) {
  const date = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return day
  return new Intl.DateTimeFormat(localeOf(lang), { ...options, timeZone: "UTC" }).format(date)
}
export const formatDay = (day: string, lang: string) =>
  format(day, lang, { day: "numeric", month: "short" })
export const formatMonth = (month: string, lang: string) =>
  format(`${month}-01`, lang, { month: "long", year: "numeric" })

/** One month's spending per category, largest first. */
export function monthTotals(
  expenses: Expense[],
  categories: ExpenseCategory[],
  month: string
) {
  const spent = new Map<string, number>()
  let total = 0
  const known = new Set(categories.map((category) => category.id))
  for (const expense of expenses) {
    if (expense.date.slice(0, 7) !== month) continue
    const id = known.has(expense.categoryId) ? expense.categoryId : ""
    spent.set(id, (spent.get(id) ?? 0) + expense.amount)
    total += expense.amount
  }
  const rows = [...categories, { id: "", name: "" } as ExpenseCategory]
    .map((category) => ({ category, spent: spent.get(category.id) ?? 0 }))
    .filter((row) => row.spent > 0 || row.category.budget !== undefined)
    .sort((a, b) => b.spent - a.spent)
  return { rows, total }
}

/** Only a web address or a path on this site is ever linked. */
export function safeLink(url: string) {
  for (const char of url) if (char <= " " || char === "\\") return null
  if (/^https?:\/\//i.test(url)) return url
  return url.startsWith("/") && !url.startsWith("//") ? url : null
}

/** For search: ignores case, accents, and the Arabic letter forms people swap. */
export const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ى/g, "ي").replace(/ة/g, "ه").trim()

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
