"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import type { InvoiceLang, InvoiceStrings } from "./dictionary"
import {
  decimalText,
  formatDay,
  formatMoney,
  type InvoiceData,
  type Totals,
} from "./money"

export type DocumentProps = {
  invoice: InvoiceData
  totals: Totals
  kind: "invoice" | "quote"
  currency: string
  lang: InvoiceLang
  t: InvoiceStrings
  /** Left out where payments do not apply. */
  paid?: number
}

export function TotalsRows({ invoice, totals, currency, lang, t, paid }: DocumentProps) {
  const money = (value: number) => <bdi>{formatMoney(value, currency, lang)}</bdi>
  const inclusive = invoice.taxMode === "inclusive"
  const row = (label: string, value: React.ReactNode, key?: string, strong?: boolean) => (
    <div
      key={key}
      className={`flex flex-wrap justify-between gap-x-6 py-0.5 ${strong ? "border-t border-current pt-1 text-base font-bold" : ""}`}
    >
      <span>{label}</span>
      <span className="ms-auto">{value}</span>
    </div>
  )
  const taxRows = invoice.taxes.map((tax, i) => {
    const name = `${tax.name || t.pricesTax} (${decimalText(tax.rate, 2)}%)`
    return row(inclusive ? t.included.replace("{name}", name) : name, money(totals.taxes[i]), tax.id)
  })
  return (
    <>
        {row(t.subtotal, money(totals.subtotal))}
        {totals.discount > 0 && row(t.discount, money(-totals.discount))}
        {!inclusive && taxRows}
        {row(t.total, money(totals.total), "total", true)}
        {inclusive && invoice.taxes.length > 0 && (
          <div className="text-xs">
            {row(t.net, money(totals.net))}
            {taxRows}
          </div>
        )}
        {paid !== undefined && (
          <>
            {row(t.paid, money(paid))}
            {row(paid > totals.total ? t.credit : t.balance, money(Math.abs(totals.total - paid)), "balance", true)}
          </>
        )}
    </>
  )
}

export function InvoiceDocument(props: DocumentProps) {
  const { invoice, totals, kind, currency, lang, t } = props
  const money = (value: number) => <bdi>{formatMoney(value, currency, lang)}</bdi>
  const day = (label: string, value: string) =>
    value && (
      <div>
        {label}: <bdi>{formatDay(value, lang)}</bdi>
      </div>
    )
  const th = "border-b border-current px-1 py-1 text-xs font-semibold"
  const td = "border-b border-border px-1 py-1.5 align-top"

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-slot="invoice-document"
      className="flex flex-col gap-6 text-start text-sm break-words"
    >
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <div className="text-2xl font-bold">
            {kind === "quote" ? t.quote : t.invoice}
            {invoice.status === "draft" && <span className="text-base font-normal"> · {t.draft}</span>}
          </div>
          <div>
            {t.number}: <bdi>{invoice.number || t.numberLater}</bdi>
          </div>
        </div>
        <div>
          {day(t.issueDate, invoice.issueDate)}
          {day(kind === "quote" ? t.validUntil : t.dueDate, invoice.dueDate)}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
        {[
          { label: t.from, party: invoice.seller },
          { label: t.to, party: invoice.customer },
        ].map(({ label, party }, i) => (
          <div key={i} className="min-w-0">
            <div className="text-xs font-semibold uppercase">{label}</div>
            <div className="font-medium">{party.name}</div>
            <div className="whitespace-pre-line">{party.details}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th scope="col" className={`${th} text-start`}>{t.description}</th>
              <th scope="col" className={`${th} text-end`}>{t.quantity}</th>
              <th scope="col" className={`${th} text-end`}>{t.unitPrice}</th>
              <th scope="col" className={`${th} text-end`}>{t.amount}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, i) => (
              <tr key={line.id}>
                <td className={`${td} min-w-24 whitespace-pre-line`}>{line.description}</td>
                <td className={`${td} text-end`}>
                  <bdi>{decimalText(line.quantity, 3)}</bdi>
                </td>
                <td className={`${td} text-end`}>{money(line.unitPrice)}</td>
                <td className={`${td} text-end`}>{money(totals.lines[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div data-slot="invoice-totals" className="ms-auto w-full max-w-72 break-inside-avoid">
        <TotalsRows {...props} />
      </div>

      {invoice.notes && (
        <div>
          <div className="text-xs font-semibold uppercase">{t.notes}</div>
          <div className="whitespace-pre-line">{invoice.notes}</div>
        </div>
      )}
    </div>
  )
}

// Printing shows only this copy, black on white, whatever the screen's theme.
const PRINT_CSS = `
@media screen { [data-invoice-print] { display: none } }
@media print {
  @page { margin: 14mm }
  :root { color-scheme: light }
  html, body { background: white !important; min-height: 0 !important; height: auto !important }
  body > :not([data-invoice-print]) { display: none !important }
  [data-invoice-print] { display: block }
  [data-invoice-print] * { color: black !important; background: transparent !important; border-color: black !important }
  [data-invoice-print] thead { display: table-header-group }
  [data-invoice-print] tr { break-inside: avoid }
}`

const never = () => () => {}

export function PrintCopy(props: DocumentProps) {
  // There is no document.body while rendering on the server.
  const mounted = React.useSyncExternalStore(never, () => true, () => false)
  if (!mounted) return null
  return createPortal(
    <div data-invoice-print>
      <style>{PRINT_CSS}</style>
      <InvoiceDocument {...props} />
    </div>,
    document.body
  )
}
