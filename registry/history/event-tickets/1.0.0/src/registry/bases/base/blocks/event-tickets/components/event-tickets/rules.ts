import type { Buyer, TicketType } from "./types"

export type SaleState = "open" | "soon" | "ended" | "soldOut" | "unknown"

/** `now` is null until a clock can be trusted. */
export function saleState(type: TicketType, now: number | null): SaleState {
  if (type.left !== undefined && type.left <= 0) return "soldOut"
  if (now === null) return type.salesStart || type.salesEnd ? "unknown" : "open"
  if (type.salesStart && now < Date.parse(type.salesStart)) return "soon"
  if (type.salesEnd && now >= Date.parse(type.salesEnd)) return "ended"
  return "open"
}

export const mostOf = (type: TicketType) =>
  Math.max(0, Math.min(type.limit, type.left ?? type.limit))

export type BuyerProblem = "needName" | "needEmail" | "badEmail" | "badPhone"
export type BuyerErrors = Partial<Record<keyof Buyer, BuyerProblem>>

export const phoneDigits = (raw: string) =>
  raw.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf)).replace(/[\s().-]/g, "")

export function checkBuyer(buyer: Buyer): BuyerErrors {
  const errors: BuyerErrors = {}
  const email = buyer.email.trim()
  const phone = buyer.phone.trim()
  if (!buyer.name.trim()) errors.name = "needName"
  const at = email.indexOf("@")
  const dot = email.lastIndexOf(".")
  if (!email) errors.email = "needEmail"
  else if (at < 1 || dot < at + 2 || dot === email.length - 1 || /\s/.test(email)) {
    errors.email = "badEmail"
  }
  if (phone && !/^\+?\d{6,15}$/.test(phoneDigits(phone))) errors.phone = "badPhone"
  return errors
}
