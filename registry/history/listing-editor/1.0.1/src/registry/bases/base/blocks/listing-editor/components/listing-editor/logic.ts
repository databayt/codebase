import type { FieldId, Listing, ListingData } from "./types"

export const SECTIONS = [
  "basics",
  "place",
  "rooms",
  "amenities",
  "photos",
  "price",
  "rules",
  "review",
] as const
export type Section = (typeof SECTIONS)[number]

export const SECTION_OF: Record<FieldId, Section> = {
  title: "basics",
  description: "basics",
  type: "basics",
  street: "place",
  city: "place",
  region: "place",
  postcode: "place",
  country: "place",
  guests: "rooms",
  bedrooms: "rooms",
  beds: "rooms",
  bathrooms: "rooms",
  amenities: "amenities",
  photos: "photos",
  price: "price",
  weeklyDiscount: "price",
  monthlyDiscount: "price",
  minNights: "price",
  arriveAfter: "rules",
  leaveBefore: "rules",
  pets: "rules",
  smoking: "rules",
  parties: "rules",
  houseRules: "rules",
}

type Typed = "price" | "weeklyDiscount" | "monthlyDiscount" | "minNights"
/** What the controls hold: numbers that are typed stay text until saved. */
export type Form = Omit<ListingData, Typed> & Record<Typed, string>

const EMPTY: ListingData = {
  title: "",
  description: "",
  type: "",
  street: "",
  city: "",
  region: "",
  postcode: "",
  country: "",
  guests: 2,
  bedrooms: 1,
  beds: 1,
  bathrooms: 1,
  amenities: [],
  photos: [],
  price: null,
  weeklyDiscount: 0,
  monthlyDiscount: 0,
  minNights: 1,
  arriveAfter: "",
  leaveBefore: "",
  pets: false,
  smoking: false,
  parties: false,
  houseRules: "",
}

export function toForm(listing: Listing | undefined, places: number): Form {
  const data = { ...EMPTY }
  for (const key of Object.keys(EMPTY) as FieldId[]) {
    if (listing?.[key] !== undefined) Object.assign(data, { [key]: listing[key] })
  }
  return {
    ...data,
    price: data.price === null ? "" : String(data.price / 10 ** places),
    weeklyDiscount: data.weeklyDiscount ? String(data.weeklyDiscount) : "",
    monthlyDiscount: data.monthlyDiscount ? String(data.monthlyDiscount) : "",
    minNights: String(data.minNights),
  }
}

/**
 * Typed digits as a whole number of the smallest unit, or null. Arabic and
 * Persian digits count. "1,250" is refused: it is 1250 to some and 1.25 to others.
 */
export function parseAmount(raw: string, places: number) {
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

export type Problem = "price" | "discount" | "nights"

/** The data to send, and the typed fields that cannot be read. */
export function read(form: Form, places: number) {
  const problems: Partial<Record<Typed, Problem>> = {}
  function number(key: Typed, digits: number, fallback: number, problem: Problem, ok: (n: number) => boolean) {
    if (!form[key].trim()) return fallback
    const value = parseAmount(form[key], digits)
    if (value !== null && ok(value)) return value
    problems[key] = problem
    return fallback
  }
  const price = form.price.trim() ? number("price", places, 0, "price", (n) => n > 0) : null
  const data: ListingData = {
    ...form,
    title: form.title.trim(),
    description: form.description.trim(),
    street: form.street.trim(),
    city: form.city.trim(),
    region: form.region.trim(),
    postcode: form.postcode.trim(),
    country: form.country.trim(),
    houseRules: form.houseRules.trim(),
    photos: form.photos.map((p) => ({ ...p, description: p.description.trim() })),
    price: problems.price ? null : price,
    weeklyDiscount: number("weeklyDiscount", 0, 0, "discount", (n) => n <= 90),
    monthlyDiscount: number("monthlyDiscount", 0, 0, "discount", (n) => n <= 90),
    minNights: number("minNights", 0, 1, "nights", (n) => n >= 1 && n <= 365),
  }
  return { data, problems }
}

/** Two forms that would save the same thing read the same. */
export function contentOf(form: Form, places: number) {
  const { data, problems } = read(form, places)
  return JSON.stringify([data, Object.keys(problems).map((key) => form[key as Typed])])
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Their copy, with what was changed here put back on top. */
export function merge(base: Form, mine: Form, theirs: Form) {
  const form = { ...theirs }
  const both: FieldId[] = []
  for (const key of Object.keys(mine) as FieldId[]) {
    if (same(mine[key], base[key])) continue
    if (!same(theirs[key], base[key]) && !same(theirs[key], mine[key])) both.push(key)
    Object.assign(form, { [key]: mine[key] })
  }
  return { form, both }
}

/** What still stands between this listing and publishing. */
export function missingFields(data: ListingData, minPhotos: number): FieldId[] {
  const needed: FieldId[] = ["title", "description", "type", "street", "city", "country"]
  const missing = needed.filter((key) => !data[key])
  if (data.photos.length < minPhotos) missing.push("photos")
  if (data.price === null) missing.push("price")
  return missing
}

/** The stay total; the discount is rounded half up to a whole minor unit, once. */
export function stayPrice(data: Pick<ListingData, "price" | "weeklyDiscount" | "monthlyDiscount">, nights: number) {
  const full = (data.price ?? 0) * nights
  const percent =
    nights >= 28 && data.monthlyDiscount
      ? data.monthlyDiscount
      : nights >= 7
        ? data.weeklyDiscount
        : 0
  const off = Math.floor((full * percent + 50) / 100)
  return { full, percent, total: full - off }
}

export function move<T>(list: T[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

const localeOf = (lang: string) => (lang === "ar" ? "ar-u-nu-latn" : "en")

const currencyFormat = (currency: string, lang: string) =>
  new Intl.NumberFormat(localeOf(lang), { style: "currency", currency })

export const currencyDigits = (currency: string) =>
  currencyFormat(currency, "en").resolvedOptions().maximumFractionDigits ?? 2

// Arabic formatting puts invisible marks around a Latin symbol, which show as "$US 20.00".
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || /\p{Script=Arabic}/u.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export const formatMoney = (minor: number, currency: string, lang: string) =>
  inOrder(currencyFormat(currency, lang).format(minor / 10 ** currencyDigits(currency)), lang)

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
