import type { StayQuery, StaySort } from "./types"

export const SORTS: StaySort[] = ["recommended", "priceLow", "priceHigh", "rating"]

export const EMPTY_QUERY: StayQuery = {
  where: "",
  checkIn: "",
  checkOut: "",
  guests: 1,
  types: [],
  amenities: [],
  bedrooms: 0,
  sort: "recommended",
}

const DAY_MS = 86_400_000

/** The UTC day number of a real YYYY-MM-DD day, or null. */
export function dayNumber(day: unknown): number | null {
  if (typeof day !== "string" || !/^\d{4}-\d\d-\d\d$/.test(day)) return null
  const at = Date.parse(`${day}T00:00:00Z`)
  // Parsing rolls 30 February over into March: only a day that reads back is real.
  if (Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== day) return null
  return at / DAY_MS
}

export const addDays = (day: string, n: number) =>
  new Date(((dayNumber(day) ?? 0) + n) * DAY_MS).toISOString().slice(0, 10)

export function nightsBetween(checkIn: string, checkOut: string) {
  const from = dayNumber(checkIn)
  const to = dayNumber(checkOut)
  return from !== null && to !== null && to > from ? to - from : 0
}

/** Today where `timeZone` is. */
export function todayIn(timeZone: string, now = Date.now()) {
  const part: Record<string, string> = {}
  const clock = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
  for (const { type, value } of clock.formatToParts(now)) part[type] = value
  return `${part.year}-${part.month}-${part.day}`
}

const list = (value: unknown) =>
  Array.isArray(value)
    ? [...new Set(value.filter((v): v is string => typeof v === "string" && v !== ""))].sort()
    : []

const amount = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined

const whole = (value: unknown, least: number, most: number) =>
  Math.min(most, Math.max(least, Math.trunc(Number(value)) || least))

/**
 * One shape for any query, so that a value read from an address can be trusted
 * and two queries that mean the same compare as the same.
 */
export function cleanQuery(input: Partial<StayQuery> | undefined): StayQuery {
  const q = input ?? {}
  const dated = nightsBetween(q.checkIn ?? "", q.checkOut ?? "") > 0
  const priceMin = amount(q.priceMin)
  let priceMax = amount(q.priceMax)
  if (priceMin !== undefined && priceMax !== undefined && priceMax < priceMin) priceMax = undefined
  return {
    where: typeof q.where === "string" ? q.where.trim().slice(0, 120) : "",
    checkIn: dated ? q.checkIn! : "",
    checkOut: dated ? q.checkOut! : "",
    guests: whole(q.guests, 1, 50),
    ...(priceMin !== undefined && { priceMin }),
    ...(priceMax !== undefined && { priceMax }),
    types: list(q.types),
    amenities: list(q.amenities),
    bedrooms: whole(q.bedrooms, 0, 20),
    sort: SORTS.includes(q.sort as StaySort) ? q.sort! : "recommended",
  }
}

export const queryKey = (query: Partial<StayQuery> | undefined) => JSON.stringify(cleanQuery(query))

/** Filters in use. Place, dates, guests and sorting are not filters. */
export const filterCount = (q: StayQuery) =>
  (q.priceMin !== undefined || q.priceMax !== undefined ? 1 : 0) +
  (q.bedrooms ? 1 : 0) +
  q.types.length +
  q.amenities.length

/** A patch for `change`: the price keys must be named to be removed. */
export const WITHOUT_FILTERS: Partial<StayQuery> = {
  priceMin: undefined,
  priceMax: undefined,
  types: [],
  amenities: [],
  bedrooms: 0,
}
