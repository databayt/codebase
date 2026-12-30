export type StaySort = "recommended" | "priceLow" | "priceHigh" | "rating"

export type StayQuery = {
  where: string
  /** A plain day, YYYY-MM-DD, or empty. It never passes through a time zone. */
  checkIn: string
  /** The day of leaving, not a night slept. */
  checkOut: string
  guests: number
  /** Per night, whole minor units. */
  priceMin?: number
  priceMax?: number
  types: string[]
  amenities: string[]
  /** At least this many; 0 means any. */
  bedrooms: number
  sort: StaySort
}

export type Stay = {
  id: string
  title: string
  area?: string
  /** Image addresses, first one first. */
  photos?: string[]
  /** One night, whole minor units. Shown only. */
  price: number
  /** Your total for the asked nights, when it is not just nights × price. */
  total?: number
  rating?: number
  bedrooms?: number
  maxGuests?: number
}

export type Choice = { id: string; label: string }

export type StaySearchRequest = StayQuery & { cursor?: string }

export type StaySearchResult =
  | { ok: true; stays: Stay[]; total: number; nextCursor?: string | null }
  | { ok: false; error?: string }

export type StaySaveResult = { ok: true } | { ok: false; error?: string }
