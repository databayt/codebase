import type { Order, OrderItem } from "./types"

export type Column = string

/** A card's place on the board. `left` means it is only kept so nothing moves under a finger. */
export type Slot = {
  id: string
  column: Column
  order: Order
  left?: { to: string | null; until?: number }
}

/** A card this screen has just moved or cancelled, kept where it was for a moment. */
export type Hold = {
  column: Column
  order: Order
  /** Null for a cancelled order. */
  to: string | null
  at: number
  until: number
}

export const time = (value: string) => {
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? 0 : ms
}

export const markItem = (items: OrderItem[], id: string, done: boolean) =>
  items.map((item) => (item.id === id ? { ...item, done } : item))

/**
 * Where every card is drawn. A card keeps its place: newcomers go to the end of
 * their column, and one that another screen moved stays behind until it expires.
 */
export function arrange(before: Slot[], orders: Order[], holds: Record<string, Hold>): Slot[] {
  const now = new Map(orders.map((order) => [order.id, order]))
  const placed = new Set<string>()
  const next: Slot[] = []

  for (const slot of before) {
    const order = now.get(slot.id)
    const hold = holds[slot.id]
    if (hold) {
      if (hold.column !== slot.column) continue
      next.push({ id: slot.id, column: slot.column, order: order ?? hold.order })
      placed.add(slot.id)
    } else if (order && order.stage === slot.column) {
      if (placed.has(slot.id)) continue
      next.push({ id: slot.id, column: slot.column, order })
      placed.add(slot.id)
    } else {
      const to = order?.stage ?? null
      const left = slot.left && slot.left.to === to ? slot.left : { to }
      next.push({ ...slot, left })
    }
  }

  const fresh = orders
    .filter((order) => !placed.has(order.id) && !holds[order.id])
    .sort((a, b) => time(a.placedAt) - time(b.placedAt))
  for (const order of fresh) next.push({ id: order.id, column: order.stage, order })
  return next
}

export const sameSlots = (a: Slot[], b: Slot[]) =>
  a.length === b.length &&
  a.every((slot, i) => {
    const other = b[i]
    return (
      slot.id === other.id &&
      slot.column === other.column &&
      slot.left?.to === other.left?.to &&
      slot.left?.until === other.left?.until &&
      !slot.left === !other.left &&
      JSON.stringify(slot.order) === JSON.stringify(other.order)
    )
  })
