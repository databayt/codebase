"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { PaymentPlanStrings } from "./dictionary"
import { formatDay, parseAmount } from "./money"
import { allocate, byDue, isDay, leftOf, type Allocation, type Plan } from "./plan"

export type PaymentDraft = {
  amount: string
  /** Empty means oldest first. */
  instalmentId: string
  date: string
  method: string
  reference: string
}
export type PaymentInput = Omit<PaymentDraft, "amount" | "instalmentId"> & {
  amount: number
  instalmentId?: string
  shownAllocation: Allocation[]
}

export const SELECT =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}

type Props = {
  plan: Plan
  start: PaymentDraft
  places: number
  busy: boolean
  failure: string
  lang: "en" | "ar"
  money: (value: number) => string
  t: PaymentPlanStrings
  onSubmit: (input: PaymentInput) => void
  onCancel: () => void
}

export function PaymentForm({ plan, start, places, busy, failure, lang, money, t, ...props }: Props) {
  const [draft, setDraft] = React.useState(start)
  const [error, setError] = React.useState("")
  // The allocation the person was shown, while they are confirming it.
  const [reviewed, setReviewed] = React.useState<string | null>(null)
  const reviewHeading = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (reviewed !== null) reviewHeading.current?.focus()
  }, [reviewed])

  const rows = byDue(plan.instalments)
  // A chosen instalment that is gone or paid stays chosen and is refused: the
  // money must not move to another one on its own.
  const chosen = draft.instalmentId ? rows.find((r) => r.id === draft.instalmentId) : undefined
  const room = draft.instalmentId
    ? chosen
      ? leftOf(chosen)
      : 0
    : rows.reduce((all, row) => all + leftOf(row), 0)
  const amount = parseAmount(draft.amount, places)
  const { parts } = allocate(rows, amount ?? 0, draft.instalmentId || undefined)
  const problem =
    !amount ? t.badAmount : amount > room ? t.tooMuch.replace("{amount}", money(room)) : !isDay(draft.date) ? t.badDate : ""
  const shown = JSON.stringify(parts)
  const confirming = reviewed !== null && !problem
  const changed = reviewed !== null && (reviewed !== shown || !!problem)

  const set = (patch: Partial<PaymentDraft>) => {
    setError("")
    setDraft((current) => ({ ...current, ...patch }))
  }
  const label = (id: string) => {
    const index = rows.findIndex((r) => r.id === id)
    return `${t.number.replace("{n}", String(index + 1))} · ${formatDay(rows[index].due, lang)}`
  }

  return (
    <form
      noValidate
      data-slot="plan-payment"
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        if (problem || !amount) {
          setReviewed(null)
          setError(problem)
          return
        }
        if (reviewed !== shown) return setReviewed(shown)
        props.onSubmit({
          ...draft,
          amount,
          instalmentId: draft.instalmentId || undefined,
          method: draft.method.trim(),
          reference: draft.reference.trim(),
          shownAllocation: parts,
        })
      }}
    >
      <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
        <legend className="px-1 font-semibold">{t.record}</legend>
        {!confirming ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.amount}>
              <Input name="amount" inputMode="decimal" autoComplete="off" autoFocus value={draft.amount} onChange={(e) => set({ amount: e.target.value })} className="h-11 text-base" />
            </Field>
            <Field label={t.apply}>
              <select name="instalment" className={SELECT} value={draft.instalmentId} onChange={(e) => set({ instalmentId: e.target.value })}>
                <option value="">{t.oldest}</option>
                {rows
                  .filter((row) => leftOf(row) > 0 || row.id === draft.instalmentId)
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {`${label(row.id)} · ${money(leftOf(row))}`}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label={t.date}>
              <Input name="date" type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} className="h-11 text-base" />
            </Field>
            <Field label={t.method}>
              <Input name="method" maxLength={60} value={draft.method} onChange={(e) => set({ method: e.target.value })} className="h-11 text-base" />
            </Field>
            <Field label={t.reference}>
              <Input name="reference" maxLength={60} value={draft.reference} onChange={(e) => set({ reference: e.target.value })} className="h-11 text-base" />
            </Field>
          </div>
        ) : (
          <div data-slot="plan-review">
            <div ref={reviewHeading} tabIndex={-1} className="mb-2 font-medium outline-none">
              {t.willApply}
            </div>
            <ul className="m-0 list-none divide-y p-0">
              {parts.map((part) => (
                <li key={part.instalmentId} className="m-0 flex justify-between gap-3 py-2">
                  <span>{label(part.instalmentId)}</span>
                  <bdi className="font-semibold">{money(part.amount)}</bdi>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between gap-3 border-t pt-2 font-bold">
              <span>{t.total}</span>
              <bdi>{money(amount!)}</bdi>
            </div>
          </div>
        )}
        {(error || failure || changed) && (
          <div role="alert" className="text-sm break-words text-destructive">
            {error || (changed ? t.recheck : failure)}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {/* Keys keep React from turning the pressed button into the other one. */}
          <Button key={confirming && !changed ? "confirm" : "review"} type="submit" className="h-11">
            {busy ? t.saving : confirming && !changed ? t.confirm : t.review}
          </Button>
          {confirming && (
            <Button key="edit" type="button" variant="outline" className="h-11" onClick={() => setReviewed(null)}>
              {t.edit}
            </Button>
          )}
          <Button type="button" variant="ghost" className="h-11" onClick={props.onCancel}>
            {t.cancel}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
