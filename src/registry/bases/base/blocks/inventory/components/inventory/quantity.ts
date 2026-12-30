const PER_UNIT = 1000

/**
 * Every quantity is a whole number of thousandths, so 1500 is 1.5. Arabic and
 * Persian digits count. No floating point. Null when it is not a quantity.
 */
export function parseQuantity(raw: string) {
  const text = raw.trim()
  if (!text || text.length > 16) return null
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
  if (whole.length > 9 || (fraction ?? "").length > 3 || (!whole && !fraction)) return null
  return Number(whole + (fraction ?? "").padEnd(3, "0"))
}

export const formatQuantity = (thousandths: number, lang: string) =>
  `\u2068${new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
    maximumFractionDigits: 3,
  }).format(thousandths / PER_UNIT)}\u2069`

export function formatMoment(instant: string, timeZone: string, lang: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return instant
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date)
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
