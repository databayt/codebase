import {
  computeTotals,
  decimalText,
  parseDecimal,
  type InvoiceData,
  type Party,
  type TaxMode,
} from "./money"

/** The editor keeps what was typed; numbers are read from it, never stored. */
export type InvoiceForm = {
  id?: string
  status: "draft" | "issued"
  number: string
  issueDate: string
  dueDate: string
  seller: Party
  customer: Party
  lines: { id: string; description: string; quantity: string; unitPrice: string }[]
  discount: string
  taxes: { id: string; name: string; rate: string }[]
  taxMode: TaxMode
  notes: string
}

export function toForm(invoice: InvoiceData, places: number): InvoiceForm {
  return {
    ...invoice,
    lines: invoice.lines.map((line) => ({
      id: line.id,
      description: line.description,
      quantity: decimalText(line.quantity, 3),
      unitPrice: decimalText(line.unitPrice, places, true),
    })),
    discount: invoice.discount ? decimalText(invoice.discount, places, true) : "",
    taxes: invoice.taxes.map((tax) => ({ ...tax, rate: decimalText(tax.rate, 2) })),
  }
}

/** What a person writes, apart from what the app hands out on saving. */
export const contentOf = (form: InvoiceForm) =>
  JSON.stringify({ ...form, id: "", status: "", number: "" })

/**
 * Reads the form. `bad` holds the fields that cannot be accepted: always the
 * unreadable numbers, and when issuing also whatever is missing.
 */
export function readForm(form: InvoiceForm, places: number, issuing: boolean) {
  const bad = new Set<string>()
  const read = (key: string, text: string, decimals: number, wholeDigits?: number) => {
    if (!text.trim()) return 0
    const value = parseDecimal(text, decimals, wholeDigits)
    if (value === null) bad.add(key)
    return value ?? 0
  }
  const data: InvoiceData = {
    ...form,
    lines: form.lines.map((line) => ({
      id: line.id,
      description: line.description.trim(),
      quantity: read(`quantity:${line.id}`, line.quantity, 3, 6),
      unitPrice: read(`price:${line.id}`, line.unitPrice, places),
    })),
    discount: read("discount", form.discount, places, 12),
    taxes: form.taxes.map((tax) => {
      const rate = read(`rate:${tax.id}`, tax.rate, 2, 3)
      if (rate > 10000) bad.add(`rate:${tax.id}`)
      return { id: tax.id, name: tax.name.trim(), rate: Math.min(rate, 10000) }
    }),
  }
  const totals = computeTotals(data)
  if (totals.tooLarge) bad.add("total")
  else if (data.discount > totals.subtotal) bad.add("discount")
  if (issuing) {
    if (!data.seller.name.trim()) bad.add("seller")
    if (!data.customer.name.trim()) bad.add("customer")
    if (!data.issueDate) bad.add("issueDate")
    if (!data.lines.length) bad.add("lines")
    for (const line of data.lines) {
      if (!line.description) bad.add(`description:${line.id}`)
      if (!line.quantity) bad.add(`quantity:${line.id}`)
    }
    for (const line of form.lines) if (!line.unitPrice.trim()) bad.add(`price:${line.id}`)
  }
  if (data.dueDate && data.issueDate && data.dueDate < data.issueDate) bad.add("dueDate")
  return { data, totals, bad }
}
