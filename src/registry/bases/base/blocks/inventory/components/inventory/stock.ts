export type StockPlace = { id: string; name: string }
export type StockLevels = Record<string, number>
/** What the server holds for one item. `version` rises with every change to it. */
export type StockState = { levels: StockLevels; version: number }
export type StockItem = StockState & {
  id: string
  name: string
  unit: string
  /** At or under this many thousandths in all places together, the item is low. 0 turns it off. */
  lowAt: number
  /** Barcodes and other codes the scan field matches. */
  codes?: string[]
}

export type ChangeType = "received" | "used" | "wasted" | "moved" | "counted"
export const CHANGE_TYPES: ChangeType[] = ["received", "used", "wasted", "moved", "counted"]

type Sent = {
  /** Store it with the change: a repeat must answer as the first did. */
  idempotencyKey: string
  itemId: string
  placeId: string
  /** Thousandths. For a count, what was found; otherwise the amount that changed. */
  quantity: number
  reason: string
  note: string
}
export type StockChange =
  | (Sent & { type: "received" })
  | (Sent & { type: "used" })
  | (Sent & { type: "wasted" })
  | (Sent & { type: "moved"; toPlaceId: string })
  /** `startedFrom` is the amount the person was counting against. */
  | (Sent & { type: "counted"; startedFrom: number })

export type StockEntry = {
  id: string
  type: ChangeType
  quantity: number
  placeId: string
  toPlaceId?: string
  /** An instant, such as 2030-01-02T09:00:00Z. */
  at: string
  by: string
  reason?: string
  note?: string
}

export type RecordResult =
  | { ok: true; item: StockState }
  /** `item` carries the current amounts when they are why it was refused. */
  | { ok: false; error?: string; item?: StockState }
export type HistoryResult = { ok: true; entries: StockEntry[] } | { ok: false; error?: string }

/** The newer of what the app passed in and what the server answered since. */
export const latest = (item: StockItem, answer?: StockState): StockItem =>
  answer && answer.version > item.version
    ? { ...item, levels: answer.levels, version: answer.version }
    : item

export const amountAt = (levels: StockLevels, placeId: string) =>
  placeId
    ? (levels[placeId] ?? 0)
    : Object.values(levels).reduce((sum, value) => sum + value, 0)

export type Status = "out" | "low" | "ok"
export function statusOf(item: StockItem, placeId: string): Status {
  if (amountAt(item.levels, placeId) <= 0) return "out"
  return item.lowAt > 0 && amountAt(item.levels, "") <= item.lowAt ? "low" : "ok"
}

/** Codes compare without case or spaces, and with Latin digits. */
export const cleanCode = (raw: string) =>
  raw
    .trim()
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf))
    .toLowerCase()

export const findByCode = (items: StockItem[], raw: string) => {
  const code = cleanCode(raw)
  return code ? items.find((item) => item.codes?.some((c) => cleanCode(c) === code)) : undefined
}

/**
 * The item whose code a barcode reader typed into an amount field. Shorter
 * numbers are left alone: they may well be amounts.
 */
export const scannedItem = (items: StockItem[], raw: string) =>
  cleanCode(raw).length >= 6 ? findByCode(items, raw) : undefined

export function filterItems(
  items: StockItem[],
  { query, filter, placeId }: { query: string; filter: "all" | "low" | "out"; placeId: string }
) {
  const wanted = query.trim().toLocaleLowerCase()
  return items.filter((item) => {
    if (placeId && !(placeId in item.levels)) return false
    if (filter !== "all" && statusOf(item, placeId) !== filter) return false
    return (
      !wanted ||
      item.name.toLocaleLowerCase().includes(wanted) ||
      !!item.codes?.some((code) => cleanCode(code).includes(cleanCode(wanted)))
    )
  })
}
