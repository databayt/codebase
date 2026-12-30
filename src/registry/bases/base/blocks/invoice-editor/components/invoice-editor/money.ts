export type Party = { name: string; details: string }
export type InvoiceLine = {
  id: string
  description: string
  /** Whole thousandths: 1500 is 1.5. */
  quantity: number
  /** Whole minor units of the currency. */
  unitPrice: number
}
/** `rate` is in basis points: 1500 is 15%. */
export type TaxRate = { id: string; name: string; rate: number }
export type TaxMode = "exclusive" | "inclusive"
export type InvoiceData = {
  id?: string
  status: "draft" | "issued"
  number: string
  /** A plain day, YYYY-MM-DD. */
  issueDate: string
  /** For a quote, the last day it holds. Empty when there is none. */
  dueDate: string
  seller: Party
  customer: Party
  lines: InvoiceLine[]
  /** One amount off the whole document, in minor units. */
  discount: number
  taxes: TaxRate[]
  taxMode: TaxMode
  notes: string
}

export type Totals = {
  lines: number[]
  subtotal: number
  discount: number
  /** What is left before tax is added, or without the tax already inside it. */
  net: number
  taxes: number[]
  tax: number
  total: number
  /** Past what can be counted exactly: do not save it. */
  tooLarge: boolean
}

export const MAX_LINES = 100
export const MAX_TAXES = 5
// Five taxes of 100% each on this still fit in a safe integer.
const MAX_AMOUNT = 1e15

/*
 * The one rounding rule: every division rounds half up to a whole minor unit.
 * It happens once per line (quantity × price) and once per tax. Every other
 * figure is a sum or a difference of those, so what is shown always adds up.
 */
function divide(a: number, b: number, by: number) {
  const two = BigInt(2)
  return Number((two * BigInt(a) * BigInt(b) + BigInt(by)) / (two * BigInt(by)))
}

const sum = (values: number[]) => values.reduce((all, value) => all + value, 0)

/** Splits `amount` in proportion to `weights`; the parts add up to it exactly. */
function share(amount: number, weights: number[]) {
  const all = sum(weights)
  if (!all) return weights.map(() => 0)
  const parts = weights.map((weight) =>
    Number((BigInt(amount) * BigInt(weight)) / BigInt(all))
  )
  const remainder = (i: number) =>
    Number((BigInt(amount) * BigInt(weights[i])) % BigInt(all))
  const order = weights.map((_, i) => i).sort((a, b) => remainder(b) - remainder(a) || a - b)
  const left = amount - sum(parts)
  for (let i = 0; i < left; i++) parts[order[i]] += 1
  return parts
}

/**
 * Each tax applies to the discounted subtotal; taxes are never charged on each
 * other. With tax inside the prices, the tax in the total is rounded once and
 * then split between the rates.
 */
export function computeTotals(
  invoice: Pick<InvoiceData, "lines" | "discount" | "taxes" | "taxMode">
): Totals {
  const lines = invoice.lines.map((line) => divide(line.quantity, line.unitPrice, 1000))
  const subtotal = sum(lines)
  const tooLarge = !Number.isSafeInteger(subtotal) || subtotal > MAX_AMOUNT
  const discount = Math.min(invoice.discount, subtotal)
  const base = tooLarge ? 0 : subtotal - discount
  const rates = invoice.taxes.map((tax) => tax.rate)
  const inclusive = invoice.taxMode === "inclusive"
  const taxes = inclusive
    ? share(divide(base, sum(rates), 10000 + sum(rates)), rates)
    : rates.map((rate) => divide(base, rate, 10000))
  const tax = sum(taxes)
  return {
    lines,
    subtotal,
    discount,
    net: inclusive ? base - tax : base,
    taxes,
    tax,
    total: inclusive ? base : base + tax,
    tooLarge,
  }
}

/**
 * Typed digits as a whole number of the smallest unit ("12.5" with 2 places is
 * 1250), or null. Arabic and Persian digits count. No floating point is used.
 */
export function parseDecimal(raw: string, places: number, wholeDigits = 9) {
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
    } else if ((char === "." || char === "," || char === "٫") && fraction === null) {
      fraction = ""
    } else return null
  }
  if (whole.length > wholeDigits || (fraction ?? "").length > places) return null
  if (fraction !== null && places === 0) return null
  if (!whole && !fraction) return null
  return Number(whole + (fraction ?? "").padEnd(places, "0"))
}

/** The reverse of `parseDecimal`, without trailing zeros unless `keep` is set. */
export function decimalText(value: number, places: number, keep = false) {
  const digits = String(value).padStart(places + 1, "0")
  const whole = digits.slice(0, digits.length - places)
  let fraction = digits.slice(digits.length - places)
  if (!places) return digits
  while (!keep && fraction.endsWith("0")) fraction = fraction.slice(0, -1)
  return fraction ? `${whole}.${fraction}` : whole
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
