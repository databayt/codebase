export type ListingPhoto = { id: string; url: string; description: string }

export type ListingData = {
  title: string
  description: string
  /** The id of one of your `types`. */
  type: string
  street: string
  city: string
  region: string
  postcode: string
  country: string
  guests: number
  bedrooms: number
  beds: number
  bathrooms: number
  amenities: string[]
  /** The first one is the cover. */
  photos: ListingPhoto[]
  /** One night, whole minor units. */
  price: number | null
  /** Whole percent off, from 7 nights and from 28 nights. */
  weeklyDiscount: number
  monthlyDiscount: number
  minNights: number
  /** HH:MM at the place. */
  arriveAfter: string
  leaveBefore: string
  pets: boolean
  smoking: boolean
  parties: boolean
  houseRules: string
}

export type FieldId = keyof ListingData

export type Listing = ListingData & {
  id?: string
  status: "draft" | "published"
  /** Grows with every change your server stores. 0 for a listing never saved. */
  version: number
}

export type FieldErrors = Partial<Record<FieldId, string>>

export type ListingSaveRequest = {
  listing: ListingData & { id?: string }
  /** The version these changes were made on. Refuse with `conflict` if it moved. */
  version: number
  /** The same again when an answer was lost: return what you did the first time. */
  idempotencyKey: string
}

type Refusal = { ok: false; error?: string; fields?: FieldErrors; conflict?: Listing }

export type ListingSaveResult = { ok: true; id: string; version: number } | Refusal

export type ListingStatusRequest = { id: string; version: number; idempotencyKey: string }

export type ListingStatusResult = { ok: true; version: number } | Refusal

export type UploadResult = { ok: true; url: string; id?: string } | { ok: false; error?: string }

export type Choice = { id: string; label: string }
