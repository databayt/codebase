export type EventInfo = {
  id: string
  title: string
  summary?: string
  venue: string
  address?: string
  /** ISO instants. */
  startsAt: string
  endsAt: string
  /** IANA name of the zone the event happens in. */
  timeZone: string
  image?: string
}

export type TicketType = {
  id: string
  name: string
  description?: string
  /** Whole minor units; 0 is free. */
  price: number
  /** ISO instants; leave out for no limit. */
  salesStart?: string
  salesEnd?: string
  /** Most of this type in one order. */
  limit: number
  /** How many remain, when you want it known. */
  left?: number
}

export type Buyer = { name: string; email: string; phone: string }

export type HoldRequest = {
  eventId: string
  items: { ticketId: string; quantity: number }[]
  /** The same again when an answer was lost. */
  idempotencyKey: string
}

/** What remains of the types that changed. */
type Left = Record<string, number>

export type HoldResult =
  /** `now` is your own clock at the moment you answer. */
  | { ok: true; holdId: string; holdUntil: string; now: string }
  | { ok: false; error?: string; soldOut?: boolean; left?: Left }

export type OrderRequest = {
  eventId: string
  holdId: string
  buyer: Buyer
  /** One per ticket; `name` may be empty. */
  tickets: { ticketId: string; name: string }[]
  /** What the buyer was shown. Compare it, never charge it. */
  shownTotal: number
  idempotencyKey: string
}

export type IssuedTicket = {
  id: string
  ticketId: string
  name?: string
  /** Read out or typed at the door. */
  code: string
  /** An image address of your own QR picture. */
  qr?: string
}

export type OrderResult =
  | { ok: true; orderId: string; tickets: IssuedTicket[] }
  | { ok: false; error?: string; expired?: boolean; soldOut?: boolean; left?: Left }
