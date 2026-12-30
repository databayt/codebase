"use client"

import * as React from "react"
import { Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { PaymentPlanStrings } from "./dictionary"
import { amountText, formatDay, parseAmount } from "./money"
import { Field } from "./payment-form"
import { addMonths, buildSchedule, byDue, contentOf, isDay, leftOf, MAX_PARTS, sum, type Plan } from "./plan"

export type ScheduleRow = { id?: string; due: string; amount: number }
type Row = { key: string; id?: string; due: string; amount: string; paid: number; locked: boolean }

type Props = {
  plan: Plan
  places: number
  busy: boolean
  failure: string
  lang: "en" | "ar"
  money: (value: number) => string
  t: PaymentPlanStrings
  onSave: (rows: ScheduleRow[]) => void
  onCancel: () => void
}

export function PlanEditor({ plan, places, busy, failure, lang, money, t, ...props }: Props) {
  const open = () => ({
    from: contentOf(plan),
    rows: byDue(plan.instalments).map(
      (row): Row => ({
        key: row.id,
        id: row.id,
        due: row.due,
        amount: amountText(row.amount, places),
        paid: row.paid,
        locked: row.amount > 0 && !leftOf(row),
      })
    ),
  })
  const [draft, setDraft] = React.useState(open)
  const [parts, setParts] = React.useState("3")
  const [first, setFirst] = React.useState("")
  const [splitError, setSplitError] = React.useState(false)
  const added = React.useRef(0)
  const { rows } = draft
  const stale = draft.from !== contentOf(plan)

  const values = rows.map((row) => parseAmount(row.amount, places))
  const rowsOk =
    rows.length > 0 &&
    rows.every((row, i) => isDay(row.due) && values[i] !== null && values[i]! > 0 && values[i]! >= row.paid)
  const difference = plan.total - sum(values.map((value) => value ?? 0))

  const setRows = (next: Row[]) => setDraft((d) => ({ ...d, rows: next }))
  const patch = (key: string, change: Partial<Row>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)))
  const fresh = (due: string, amount: string): Row => ({
    key: `new-${++added.current}`,
    due,
    amount,
    paid: 0,
    locked: false,
  })

  function split() {
    const kept = rows.filter((row) => row.paid > 0)
    const rest = plan.total - sum(kept.map((row) => parseAmount(row.amount, places) ?? 0))
    const count = parseAmount(parts, 0) ?? 0
    const made = count >= 1 && count <= MAX_PARTS && rest >= count ? buildSchedule(rest, count, first) : []
    setSplitError(!made.length)
    if (!made.length) return
    const next = [...kept, ...made.map((row) => fresh(row.due, amountText(row.amount, places)))]
    setRows(next.sort((a, b) => (a.due < b.due ? -1 : 1)))
  }

  return (
    <form
      noValidate
      data-slot="plan-editor"
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        if (stale || !rowsOk || difference) return
        props.onSave(
          rows
            .map((row, i) => ({ id: row.id, due: row.due, amount: values[i]! }))
            .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
        )
      }}
    >
      <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4">
        <legend className="px-1 font-semibold">{t.editPlan}</legend>
        <div className="font-medium">
          {t.total}: <bdi>{money(plan.total)}</bdi>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28">
            <Field label={t.parts}>
              <Input name="parts" inputMode="numeric" value={parts} onChange={(e) => setParts(e.target.value)} className="h-11 text-base" />
            </Field>
          </div>
          <div className="min-w-40 flex-1">
            <Field label={t.firstDue}>
              <Input name="first" type="date" value={first} onChange={(e) => setFirst(e.target.value)} className="h-11 text-base" />
            </Field>
          </div>
          <Button type="button" variant="outline" className="h-11" onClick={split}>
            {t.split}
          </Button>
          <div className="w-full text-sm text-muted-foreground">{t.splitHint}</div>
          {splitError && (
            <div role="alert" className="w-full text-sm text-destructive">
              {t.badSplit}
            </div>
          )}
        </div>

        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {rows.map((row, i) => {
            const name = t.number.replace("{n}", String(i + 1))
            return (
              <li key={row.key} data-slot="plan-row" className="m-0 flex flex-wrap items-center gap-2 border-t pt-2">
                <span className="w-full text-sm font-medium sm:w-24">{name}</span>
                {row.locked ? (
                  <span className="min-w-0 flex-1 text-sm text-muted-foreground">
                    {formatDay(row.due, lang)} · <bdi>{money(row.paid)}</bdi> · {t.locked}
                  </span>
                ) : (
                  <>
                    <Input type="date" aria-label={`${t.due}: ${name}`} value={row.due} onChange={(e) => patch(row.key, { due: e.target.value })} className="h-11 min-w-32 flex-1 text-base" />
                    <Input inputMode="decimal" aria-label={`${t.rowAmount}: ${name}`} value={row.amount} onChange={(e) => patch(row.key, { amount: e.target.value })} className="h-11 w-24 text-base" />
                    {row.paid > 0 ? (
                      <span className="w-full text-sm text-muted-foreground">
                        {t.paidSoFar.replace("{amount}", money(row.paid))}
                      </span>
                    ) : (
                      <Button type="button" variant="ghost" className="size-11" aria-label={t.removeRow.replace("{n}", String(i + 1))} onClick={() => setRows(rows.filter((r) => r.key !== row.key))}>
                        <Trash2 aria-hidden />
                      </Button>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
        <Button
          type="button"
          variant="outline"
          className="h-11 self-start"
          disabled={rows.length >= MAX_PARTS}
          onClick={() => {
            const last = rows[rows.length - 1]?.due ?? ""
            setRows([...rows, fresh(isDay(last) ? addMonths(last, 1) : "", amountText(Math.max(difference, 0), places))])
          }}
        >
          {t.addRow}
        </Button>

        <div role="status" data-slot="plan-difference" className={difference ? "text-sm font-medium text-destructive" : "text-sm"}>
          {difference > 0
            ? t.under.replace("{amount}", money(difference))
            : difference < 0
              ? t.over.replace("{amount}", money(-difference))
              : t.balanced}
        </div>
        {!rowsOk && <div className="text-sm text-destructive">{t.badRow}</div>}
        {stale && (
          <div role="alert" className="flex flex-col items-start gap-2 text-sm">
            <span className="text-destructive">{t.stale}</span>
            <Button type="button" variant="outline" className="h-11" onClick={() => setDraft(open())}>
              {t.startAgain}
            </Button>
          </div>
        )}
        {failure && (
          <div role="alert" className="text-sm break-words text-destructive">
            {failure}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11" disabled={stale || !rowsOk || !!difference}>
            {busy ? t.saving : t.save}
          </Button>
          <Button type="button" variant="ghost" className="h-11" onClick={props.onCancel}>
            {t.cancel}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
