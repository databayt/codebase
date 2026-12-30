const ARABIC = /\p{Script=Arabic}/u

/**
 * Arabic formatting puts invisible marks around a Latin symbol, which show as
 * "$US 20.00". Without them, and isolated, it reads "20.00 US$" anywhere.
 */
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || ARABIC.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export function formatMoney(minor: number, currency: string, lang: string) {
  const format = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
    style: "currency",
    currency,
  })
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2
  return inOrder(format.format(minor / 10 ** digits), lang)
}
