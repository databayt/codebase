export const MAX_QUANTITY = 99
export const MAX_LINES = 30
export const MAX_NOTE = 140

// Pure cart rules: no React, no storage. Every amount is a whole number of the
// currency's minor units (cents, fils, or whole units where there are none).
export type MenuOption = { id: string; name: string; price: number; soldOut?: boolean }
export type MenuGroup = {
  id: string
  name: string
  min: number
  max: number
  options: MenuOption[]
}
export type MenuItem = {
  id: string
  name: string
  description?: string
  price: number
  image?: string
  soldOut?: boolean
  groups?: MenuGroup[]
}
export type MenuCategory = { id: string; name: string; items: MenuItem[] }

/** What is stored: ids only. Names and prices always come from the current menu. */
export type CartLine = { itemId: string; optionIds: string[]; quantity: number; note: string }
export type Attempt = { key: string; sig: string; at: number }
export type CartData = { lines: CartLine[]; attempt: Attempt | null; settled: string[] }

export type ResolvedLine = {
  id: string
  line: CartLine
  item?: MenuItem
  options: MenuOption[]
  total: number
  /** Why this line cannot be ordered as it stands. */
  problem: "gone" | "soldOut" | "options" | null
}

export const lineId = (line: CartLine) =>
  JSON.stringify([line.itemId, [...line.optionIds].sort(), line.note.trim()])

const clamp = (quantity: number) => Math.min(Math.max(Math.round(quantity) || 1, 1), MAX_QUANTITY)

/** Adds a line, or raises the quantity of an identical one. */
export function addLine(lines: CartLine[], incoming: CartLine): CartLine[] {
  const line = {
    ...incoming,
    note: incoming.note.trim().slice(0, MAX_NOTE),
    quantity: clamp(incoming.quantity),
  }
  const id = lineId(line)
  if (lines.some((other) => lineId(other) === id)) {
    return lines.map((other) =>
      lineId(other) === id ? { ...other, quantity: clamp(other.quantity + line.quantity) } : other
    )
  }
  return lines.length < MAX_LINES ? [...lines, line] : lines
}

export function setQuantity(lines: CartLine[], id: string, quantity: number): CartLine[] {
  if (quantity < 1) return lines.filter((line) => lineId(line) !== id)
  return lines.map((line) => (lineId(line) === id ? { ...line, quantity: clamp(quantity) } : line))
}

/** Takes an order's lines out of the cart, leaving anything added since. */
export function subtractLines(lines: CartLine[], sent: CartLine[]): CartLine[] {
  const ordered = new Map(sent.map((line) => [lineId(line), line.quantity]))
  return lines.flatMap((line) => {
    const left = line.quantity - (ordered.get(lineId(line)) ?? 0)
    return left > 0 ? [{ ...line, quantity: left }] : []
  })
}

const isText = (value: unknown): value is string => typeof value === "string"

/** Storage can hold anything (old versions, hand edits), so trust none of it. */
export function parseCart(raw: string | null): CartData {
  let data: Partial<Record<keyof CartData, unknown>> = {}
  try {
    data = JSON.parse(raw ?? "") ?? {}
  } catch {}
  let lines: CartLine[] = []
  for (const line of Array.isArray(data.lines) ? data.lines : []) {
    if (!isText(line?.itemId) || !Array.isArray(line.optionIds)) continue
    if (!Number.isInteger(line.quantity) || line.quantity < 1) continue
    lines = addLine(lines, {
      itemId: line.itemId,
      optionIds: [...new Set<string>(line.optionIds.filter(isText))],
      quantity: line.quantity,
      note: isText(line.note) ? line.note : "",
    })
  }
  const attempt = data.attempt as Attempt | null | undefined
  return {
    lines,
    attempt:
      isText(attempt?.key) && isText(attempt.sig) && typeof attempt.at === "number"
        ? attempt
        : null,
    settled: Array.isArray(data.settled) ? data.settled.filter(isText) : [],
  }
}

/** Prices the stored lines from today's menu and flags the ones it no longer allows. */
export function resolveLines(lines: CartLine[], menu: MenuCategory[]): ResolvedLine[] {
  const items = new Map(menu.flatMap(({ items }) => items.map((item) => [item.id, item])))
  return lines.map((line) => {
    const item = items.get(line.itemId)
    const groups = item?.groups ?? []
    const all = groups.flatMap((group) => group.options)
    const options = line.optionIds.flatMap((id) => all.find((option) => option.id === id) ?? [])
    const fits = groups.every((group) => {
      const count = group.options.filter(({ id }) => line.optionIds.includes(id)).length
      return count >= group.min && count <= group.max
    })
    const problem = !item
      ? "gone"
      : item.soldOut || options.some((option) => option.soldOut)
        ? "soldOut"
        : options.length !== line.optionIds.length || !fits
          ? "options"
          : null
    const unit = options.reduce((sum, option) => sum + option.price, item?.price ?? 0)
    return { id: lineId(line), line, item, options, total: unit * line.quantity, problem }
  })
}

export const subtotalOf = (resolved: ResolvedLine[]) =>
  resolved.reduce((sum, line) => sum + (line.problem ? 0 : line.total), 0)

/** Two submits with the same signature are the same order being retried. */
export const attemptSignature = (lines: CartLine[], fulfillment: string, address: string) =>
  JSON.stringify([
    lines.map((line) => `${lineId(line)}x${line.quantity}`).sort(),
    fulfillment,
    address.trim(),
  ])

/**
 * Arabic formatting puts invisible marks around a Latin symbol, which show as
 * "$US 20.00". Without them, and isolated, it reads "20.00 US$" anywhere.
 */
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || /\p{Script=Arabic}/u.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export function formatMoney(minor: number, currency: string, lang: string) {
  const format = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
    style: "currency",
    currency,
  })
  return inOrder(format.format(minor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)), lang)
}

/** Accepts Arabic and Persian digits, spaces and dashes. Null when it is not a phone number. */
export function normalizePhone(raw: string): string | null {
  const phone = raw
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf))
    .replace(/[\s().-]/g, "")
  return /^\+?\d{7,15}$/.test(phone) ? phone : null
}
