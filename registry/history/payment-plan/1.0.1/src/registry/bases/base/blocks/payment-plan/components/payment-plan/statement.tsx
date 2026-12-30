"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import type { PaymentPlanStrings } from "./dictionary"
import { formatDay } from "./money"
import { byDue, statusOf, summarize, type Plan } from "./plan"

// Printing shows only this copy, black on white, whatever the screen's theme.
const PRINT_CSS = `
@media screen { [data-plan-statement] { display: none } }
@media print {
  @page { margin: 14mm }
  :root { color-scheme: light }
  html, body { background: white !important; min-height: 0 !important; height: auto !important }
  body > :not([data-plan-statement]) { display: none !important }
  [data-plan-statement] { display: block }
  [data-plan-statement] * { color: black !important; background: transparent !important; border-color: black !important }
  [data-plan-statement] thead { display: table-header-group }
  [data-plan-statement] tr { break-inside: avoid }
}`

const never = () => () => {}

type Props = {
  plan: Plan
  payer?: string
  issuer?: string
  today: string
  lang: "en" | "ar"
  money: (value: number) => string
  t: PaymentPlanStrings
}

export function Statement({ plan, payer, issuer, today, lang, money, t }: Props) {
  // There is no document.body while rendering on the server.
  const mounted = React.useSyncExternalStore(never, () => true, () => false)
  if (!mounted) return null
  const figures = summarize(plan)
  const status = {
    paid: t.statusPaid,
    overdue: t.statusOverdue,
    due: t.statusDue,
    partly: t.statusPartly,
    upcoming: t.statusUpcoming,
  }
  const table = (head: string[], rows: string[][]) => (
    <table className="my-3 w-full border-collapse text-sm">
      <thead>
        <tr>
          {head.map((cell, i) => (
            <th key={i} className="border-b py-1 text-start">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j} className="border-b py-1 pe-2 align-top">
                <bdi>{cell}</bdi>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
  return createPortal(
    <div data-plan-statement dir={lang === "ar" ? "rtl" : "ltr"}>
      <style>{PRINT_CSS}</style>
      <div className="text-xl font-bold">{t.statement}</div>
      {issuer && <div>{`${t.from}: ${issuer}`}</div>}
      {payer && <div>{`${t.payer}: ${payer}`}</div>}
      {today && <div>{`${t.printedOn}: ${formatDay(today, lang)}`}</div>}
      {table(
        ["#", t.due, t.rowAmount, t.paid, ""],
        byDue(plan.instalments).map((row, i) => [
          String(i + 1),
          formatDay(row.due, lang),
          money(row.amount),
          money(row.paid),
          status[statusOf(row, today)],
        ])
      )}
      {!!plan.payments?.length && (
        <>
          <div className="font-semibold">{t.payments}</div>
          {table(
            [t.date, t.amount, t.methodShort, t.referenceShort],
            plan.payments.map((p) => [formatDay(p.date, lang), money(p.amount), p.method ?? "", p.reference ?? ""])
          )}
        </>
      )}
      <div>{`${t.total}: ${money(figures.total)}`}</div>
      <div>{`${t.paid}: ${money(figures.paid)}`}</div>
      <div className="font-bold">{`${t.left}: ${money(figures.left)}`}</div>
    </div>,
    document.body
  )
}
