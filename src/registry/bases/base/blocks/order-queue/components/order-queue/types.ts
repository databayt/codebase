export type Stage = {
  id: string
  name: string
  /** Minutes of waiting after which an order in this stage is late. */
  lateAfter?: number
}

export type OrderItem = {
  id: string
  name: string
  quantity: number
  options?: string[]
  note?: string
  done?: boolean
}

export type OrderKind = "table" | "pickup" | "delivery"

export type Order = {
  id: string
  /** Grows with every change the server records. */
  version: number
  number: string
  stage: string
  kind: OrderKind
  /** A table number, a shelf, a rider: shown beside the kind. */
  place?: string
  /** An instant from the server's clock. */
  placedAt: string
  items: OrderItem[]
  note?: string
}

export type MoveRequest = { id: string; version: number; to: string }
export type ItemRequest = { id: string; version: number; itemId: string; done: boolean }
export type CancelRequest = { id: string; version: number; reason: string }

export type ChangeResult =
  | { ok: true; version: number }
  /** Somebody else changed it first. `order` is how it is now, or null when it left the board. */
  | { ok: false; conflict: true; order: Order | null }
  | { ok: false; conflict?: false; error?: string }
