export const MAX_QUANTITY = 99
export const MAX_LINES = 50
export const MAX_NOTE = 140

// Pure till rules: no React, no storage. Every amount is a whole number of the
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
  price: number
  soldOut?: boolean
  groups?: MenuGroup[]
}
export type MenuCategory = { id: string; name: string; items: MenuItem[] }

export type Service = "dine-in" | "takeaway"
export type TicketLine = { itemId: string; optionIds: string[]; quantity: number; note: string }
export type Ticket = {
  lines: TicketLine[]
  service: Service
  name: string
  note: string
  /** Idempotency key of the charge in progress. Any change to the ticket drops it. */
  key: string | null
}

export const EMPTY_TICKET: Ticket = {
  lines: [],
  service: "dine-in",
  name: "",
  note: "",
  key: null,
}

export type ResolvedLine = {
  id: string
  line: TicketLine
  item?: MenuItem
  options: MenuOption[]
  total: number
  /** Why this line cannot be sold as it stands. */
  problem: "gone" | "soldOut" | "options" | null
}

export const lineId = (line: TicketLine) =>
  JSON.stringify([line.itemId, [...line.optionIds].sort(), line.note.trim()])

const clamp = (quantity: number) => Math.min(Math.max(Math.round(quantity) || 1, 1), MAX_QUANTITY)

/**
 * Puts a line on the ticket, merging it with an identical one. With `replacing`
 * it takes that line's place, which is how a line is edited.
 */
export function putLine(lines: TicketLine[], incoming: TicketLine, replacing?: string) {
  const line = {
    ...incoming,
    note: incoming.note.trim().slice(0, MAX_NOTE),
    quantity: clamp(incoming.quantity),
  }
  const id = lineId(line)
  const at = lines.findIndex((other) => lineId(other) === replacing)
  const rest = at < 0 ? lines : lines.filter((_, i) => i !== at)
  if (rest.some((other) => lineId(other) === id)) {
    return rest.map((other) =>
      lineId(other) === id ? { ...other, quantity: clamp(other.quantity + line.quantity) } : other
    )
  }
  if (rest.length >= MAX_LINES) return lines
  const next = [...rest]
  next.splice(at < 0 ? next.length : at, 0, line)
  return next
}

export function setQuantity(lines: TicketLine[], id: string, quantity: number) {
  if (quantity < 1) return lines.filter((line) => lineId(line) !== id)
  return lines.map((line) => (lineId(line) === id ? { ...line, quantity: clamp(quantity) } : line))
}

const isText = (value: unknown): value is string => typeof value === "string"

/** Storage can hold anything (old versions, hand edits), so trust none of it. */
export function parseTicket(raw: string | null): Ticket {
  let data: Partial<Record<keyof Ticket, unknown>> = {}
  try {
    data = JSON.parse(raw ?? "") ?? {}
  } catch {}
  let lines: TicketLine[] = []
  for (const line of Array.isArray(data.lines) ? data.lines : []) {
    if (!isText(line?.itemId) || !Array.isArray(line.optionIds)) continue
    if (!Number.isInteger(line.quantity) || line.quantity < 1) continue
    lines = putLine(lines, {
      itemId: line.itemId,
      optionIds: [...new Set<string>(line.optionIds.filter(isText))],
      quantity: line.quantity,
      note: isText(line.note) ? line.note : "",
    })
  }
  return {
    lines,
    service: data.service === "takeaway" ? "takeaway" : "dine-in",
    name: isText(data.name) ? data.name.slice(0, 60) : "",
    note: isText(data.note) ? data.note.slice(0, 280) : "",
    key: isText(data.key) && lines.length ? data.key : null,
  }
}

/** Prices the lines from today's menu and flags the ones it no longer allows. */
export function resolveLines(lines: TicketLine[], menu: MenuCategory[]): ResolvedLine[] {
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

const formatter = (currency: string, lang: string) =>
  new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-latn" : "en", { style: "currency", currency })

export const currencyDigits = (currency: string) =>
  formatter(currency, "en").resolvedOptions().maximumFractionDigits ?? 2

/**
 * Arabic formatting puts invisible marks around a Latin symbol, which show as
 * "$US 20.00". Without them, and isolated, it reads "20.00 US$" anywhere.
 */
const inOrder = (text: string, lang: string) =>
  lang !== "ar" || /\p{Script=Arabic}/u.test(text)
    ? text
    : `\u2066${text.replace(/[\u200e\u200f\u061c]/g, "")}\u2069`

export const formatMoney = (minor: number, currency: string, lang: string) =>
  inOrder(formatter(currency, lang).format(minor / 10 ** currencyDigits(currency)), lang)

/** Latin digits and a dot, from whatever keyboard typed it. */
const latin = (raw: string) =>
  raw
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf))
    .replace(/[,٫]/g, ".")

/**
 * A typed amount as `{ text, minor }`, or null when it is not one. It works on
 * the digits, never on a floating point number.
 */
export function parseAmount(raw: string, digits: number) {
  // "1,250" is 1250 to some and 1.25 to others: ask again, do not guess.
  if (raw.length > 24 || /^(?![0٠۰]*,)\p{Nd}+,\p{Nd}{3}$/u.test(raw.trim())) return null
  const text = latin(raw).trim()
  const match = /^(\d{0,9})(?:\.(\d*))?$/.exec(text)
  if (!match || (match[2] !== undefined && (digits === 0 || match[2].length > digits))) return null
  const [, whole, fraction = ""] = match
  return { text, minor: Number(whole + fraction.padEnd(digits, "0")) }
}

/** Likely notes to be handed over: the next few round amounts above the total. */
export function cashSuggestions(total: number, digits: number): number[] {
  if (total <= 0) return []
  const amounts = [1, 5, 10, 20, 50, 100, 500, 1000, 5000, 10000, 50000, 100000].map((note) => {
    const step = note * 10 ** digits
    return Math.ceil(total / step) * step
  })
  return [...new Set(amounts)].filter((amount) => amount > total).slice(0, 3)
}

/** For search: ignores case, accents, and the Arabic letter forms people swap. */
export const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ى/g, "ي").replace(/ة/g, "ه").trim()
