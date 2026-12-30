export type Instalment = {
  id: string
  // Every amount is a whole number of minor units; every day is "YYYY-MM-DD".
  due: string
  amount: number
  paid: number
}
export type PlanPayment = {
  id: string
  date: string
  amount: number
  method?: string
  reference?: string
}
export type Plan = {
  id: string
  /** Rises with every change your server makes to the plan. */
  version: number
  total: number
  instalments: Instalment[]
  /** Shown on the statement. */
  payments?: PlanPayment[]
}
export type Allocation = { instalmentId: string; amount: number }

export const MAX_PARTS = 60

export const sum = (values: number[]) => values.reduce((all, value) => all + value, 0)

/** `parts` whole amounts that add up to `total`; the first ones take the remainder. */
export function splitAmount(total: number, parts: number) {
  if (!Number.isSafeInteger(total) || !Number.isInteger(parts) || parts < 1 || total < 0) return []
  const base = Math.floor(total / parts)
  const rest = total - base * parts
  return Array.from({ length: parts }, (_, i) => base + (i < rest ? 1 : 0))
}

const daysIn = (year: number, month: number) =>
  month === 2
    ? year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
      ? 29
      : 28
    : [4, 6, 9, 11].includes(month)
      ? 30
      : 31

export function isDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const [year, month, date] = day.split("-").map(Number)
  return year > 0 && month >= 1 && month <= 12 && date >= 1 && date <= daysIn(year, month)
}

/**
 * The same day of the month, `months` later, or that month's last day. Always
 * count from the first due day: stepping from the last result turns 31 January
 * into 28 March.
 */
export function addMonths(first: string, months: number) {
  const [year, month, date] = first.split("-").map(Number)
  const index = year * 12 + month - 1 + months
  const y = Math.floor(index / 12)
  const m = (index % 12) + 1
  const pad = (value: number, size = 2) => String(value).padStart(size, "0")
  return `${pad(y, 4)}-${pad(m)}-${pad(Math.min(date, daysIn(y, m)))}`
}

export const buildSchedule = (total: number, parts: number, first: string) =>
  isDay(first)
    ? splitAmount(total, parts).map((amount, i) => ({ due: addMonths(first, i), amount }))
    : []

export const leftOf = (row: Instalment) => Math.max(row.amount - row.paid, 0)

export const byDue = (rows: Instalment[]) =>
  [...rows].sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))

export type InstalmentStatus = "paid" | "overdue" | "due" | "partly" | "upcoming"

/** With no `today` (during server render) nothing is called due or overdue. */
export function statusOf(row: Instalment, today: string): InstalmentStatus {
  if (!leftOf(row)) return "paid"
  if (today && row.due < today) return "overdue"
  if (today && row.due === today) return "due"
  return row.paid > 0 ? "partly" : "upcoming"
}

export function summarize(plan: Plan) {
  const paid = sum(plan.instalments.map((row) => row.paid))
  const next = byDue(plan.instalments).find((row) => leftOf(row) > 0)
  return { total: plan.total, paid, left: Math.max(plan.total - paid, 0), next }
}

/**
 * Spreads a payment over the oldest instalments first, or puts it all on the
 * chosen one. `over` is what has nowhere to go.
 */
export function allocate(rows: Instalment[], amount: number, chosen?: string) {
  const parts: Allocation[] = []
  let over = amount
  for (const row of byDue(rows)) {
    if (chosen && row.id !== chosen) continue
    const part = Math.min(over, leftOf(row))
    if (part > 0) parts.push({ instalmentId: row.id, amount: part })
    over -= part
  }
  return { parts, over }
}

/** What makes a plan different: a refresh that changes none of it is not a change. */
export const contentOf = (plan: Plan) =>
  JSON.stringify([plan.total, plan.instalments.map((r) => [r.id, r.due, r.amount, r.paid])])
