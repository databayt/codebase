"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import type { CashierLang, CashierStrings } from "./dictionary"
import { formatMoney, type Service } from "./ticket"

/** A sale as it stood when it was charged: later menu changes do not alter it. */
export type ReceiptData = {
  issuedAt: Date
  reference?: string
  service: Service
  name: string
  note: string
  lines: { name: string; options: string[]; note: string; quantity: number; total: number }[]
  total: number
  tendered: number
}

type Props = {
  receipt: ReceiptData
  title?: string
  currency: string
  lang: CashierLang
  t: CashierStrings
}

export function Receipt({ receipt, title, currency, lang, t }: Props) {
  const money = (value: number) => <bdi>{formatMoney(value, currency, lang)}</bdi>
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex flex-wrap justify-between gap-x-3">
      <span>{label}</span>
      <span className="ms-auto">{value}</span>
    </div>
  )
  const change = receipt.tendered - receipt.total

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-slot="receipt"
      className="space-y-1 text-start text-xs leading-snug break-words"
    >
      <div className="text-center text-sm font-bold">{title ?? t.receipt}</div>
      <div>
        <bdi>
          {new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(receipt.issuedAt)}
        </bdi>
      </div>
      {receipt.reference && row(t.reference, <bdi>{receipt.reference}</bdi>)}
      <div className="font-bold">{receipt.service === "takeaway" ? t.takeaway : t.dineIn}</div>
      {receipt.name && <div>{receipt.name}</div>}
      <ul className="m-0 list-none space-y-1 border-y border-dashed border-current p-0 py-1">
        {receipt.lines.map((line, i) => (
          <li key={i} className="m-0">
            <div className="flex justify-between gap-3">
              <span className="min-w-0">
                {line.quantity}× <bdi>{line.name}</bdi>
              </span>
              <span className="shrink-0">{money(line.total)}</span>
            </div>
            {line.options.length > 0 && <div className="ps-3">+ {line.options.join(" · ")}</div>}
            {line.note && <div className="ps-3 italic">{line.note}</div>}
          </li>
        ))}
      </ul>
      {receipt.note && <div>{receipt.note}</div>}
      <div className="text-sm font-bold">{row(t.total, money(receipt.total))}</div>
      {row(t.received, money(receipt.tendered))}
      {change > 0 && row(t.change, money(change))}
      <div className="pt-2 text-center">{t.thanks}</div>
    </div>
  )
}

// Printing shows only this copy, black on white, whatever the screen's theme.
const PRINT_CSS = `
@media screen { [data-cashier-print] { display: none } }
@media print {
  @page { margin: 4mm }
  html, body { background: white !important; min-height: 0 !important }
  body > :not([data-cashier-print]) { display: none !important }
  [data-cashier-print] { display: block; max-width: 72mm; color: black }
}`

export function PrintCopy(props: Props) {
  return createPortal(
    <div data-cashier-print>
      <style>{PRINT_CSS}</style>
      <Receipt {...props} />
    </div>,
    document.body
  )
}
