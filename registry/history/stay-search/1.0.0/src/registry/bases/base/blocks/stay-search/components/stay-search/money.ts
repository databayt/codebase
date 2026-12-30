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

/**
 * A typed price as whole minor units, or null. Arabic and Persian digits count.
 * "1,250" is refused: it is 1250 to some readers and 1.25 to others.
 */
export function parsePrice(raw: string, places: number) {
  const text = raw.trim()
  if (!text || text.length > 20) return null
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
  if (!whole && !fraction) return null
  if (whole.length > 9 || (fraction ?? "").length > places) return null
  if (fraction !== null && places === 0) return null
  return Number(whole + (fraction ?? "").padEnd(places, "0"))
}

export const priceText = (minor: number | undefined, places: number) =>
  minor === undefined ? "" : String(minor / 10 ** places)
