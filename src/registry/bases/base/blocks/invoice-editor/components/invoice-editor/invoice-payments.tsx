"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

import type { InvoiceLang, InvoiceStrings } from "./dictionary"
import {
  currencyDigits,
  decimalText,
  formatDay,
  formatMoney,
  newKey,
  parseDecimal,
  todayIn,
} from "./money"
import { useKeepFocus } from "./use-keep-focus"

export const PAYMENT_METHODS = ["cash", "transfer", "card", "other"] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export type Payment = { id: string; amount: number; date: string; method: PaymentMethod }
export type PaymentRequest = {
  invoiceId: string
  /** Whole minor units. */
  amount: number
  date: string
  method: PaymentMethod
  /** The same on every retry: a repeat must return the first payment. */
  idempotencyKey: string
}
export type PaymentResult = { ok: true; id: string } | { ok: false; error?: string }

/**
 * The app's payments, plus those recorded here until the app's list changes.
 * `record` marks which invoice they belong to: a late answer for another one
 * is dropped.
 */
export function usePayments(payments: Payment[], record: number) {
  const seen = JSON.stringify([record, payments])
  const [local, setLocal] = React.useState({ seen, record, added: [] as Payment[] })
  if (local.seen !== seen) setLocal({ seen, record, added: [] })
  const known = new Set(payments.map((payment) => payment.id))
  const list = [...payments, ...local.added.filter((payment) => !known.has(payment.id))]
  return {
    list,
    paid: list.reduce((all, payment) => all + payment.amount, 0),
    add: (payment: Payment) =>
      setLocal((now) =>
        now.record === record
          ? { ...now, added: [...now.added.filter((p) => p.id !== payment.id), payment] }
          : now
      ),
  }
}

type Props = {
  invoiceId: string
  payments: Payment[]
  balance: number
  currency: string
  timeZone: string
  lang: InvoiceLang
  t: InvoiceStrings
  onRecord?: (request: PaymentRequest) => Promise<PaymentResult>
  onRecorded: (payment: Payment) => void
}

export function InvoicePayments({ invoiceId, payments, balance, currency, timeZone, lang, t, onRecord, onRecorded }: Props) {
  const places = currencyDigits(currency)
  const money = (value: number) => formatMoney(value, currency, lang)
  const [open, setOpen] = React.useState(false)
  const [amount, setAmount] = React.useState("")
  const [date, setDate] = React.useState("")
  const [method, setMethod] = React.useState<PaymentMethod>("cash")
  const [problem, setProblem] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  useKeepFocus(busy)
  const [note, setNote] = React.useState("")
  const running = React.useRef(false)
  const attempt = React.useRef<{ print: string; key: string } | null>(null)
  const opener = React.useRef<HTMLButtonElement>(null)
  const title = React.useRef<HTMLDivElement>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (running.current || !onRecord) return
    const value = parseDecimal(amount, places, 12)
    if (!value || value > balance) return setProblem(t.badAmount)
    if (!date) return setProblem(t.badDate)
    const print = JSON.stringify([invoiceId, value, date, method])
    if (attempt.current?.print !== print) attempt.current = { print, key: newKey() }

    running.current = true
    setBusy(true)
    setProblem("")
    let result: PaymentResult
    try {
      result = await onRecord({ invoiceId, amount: value, date, method, idempotencyKey: attempt.current.key })
    } catch {
      result = { ok: false }
    }
    running.current = false
    setBusy(false)
    if (!result.ok) return setProblem(result.error ?? t.paymentFailed)
    attempt.current = null
    onRecorded({ id: result.id, amount: value, date, method })
    setNote(t.recorded)
    setOpen(false)
    setTimeout(() => (opener.current ?? title.current)?.focus())
  }

  const select = "h-10 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

  return (
    <div data-slot="invoice-payments" className="flex flex-col gap-3 rounded-xl border bg-card p-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div ref={title} tabIndex={-1} className="font-semibold outline-none">
          {t.payments}
        </div>
        {onRecord && balance > 0 && (
          <Button
            ref={opener}
            type="button"
            className="h-10"
            onClick={() => {
              setAmount(decimalText(balance, places, true))
              setDate(todayIn(timeZone))
              setProblem("")
              setNote("")
              setOpen(true)
            }}
          >
            {t.record}
          </Button>
        )}
      </div>
      <span role="status" className="sr-only">
        {note}
      </span>
      {payments.length > 0 && (
        <ul className="m-0 list-none p-0 text-sm">
          {payments.map((payment) => (
            <li key={payment.id} className="m-0 flex flex-wrap justify-between gap-x-3 border-t py-1.5">
              <span>
                <bdi>{formatDay(payment.date, lang)}</bdi> · {t[payment.method]}
              </span>
              <bdi className="ms-auto font-medium">{money(payment.amount)}</bdi>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={open}
        onOpenChange={(value: boolean) => {
          if (!running.current) setOpen(value)
        }}
      >
        <DialogContent dir={lang === "ar" ? "rtl" : "ltr"} showCloseButton={false} className="text-start">
          <DialogTitle className="m-0 text-lg font-semibold tracking-normal">{t.record}</DialogTitle>
          <DialogDescription>
            {t.balance}: <bdi>{money(balance)}</bdi>
          </DialogDescription>
          <form noValidate onSubmit={submit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm">
              {t.paymentAmount}
              <Input name="amount" dir="ltr" inputMode="decimal" autoComplete="off" className="h-10 text-end" value={amount} readOnly={busy} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {t.paymentDate}
              <Input name="date" type="date" className="h-10" value={date} readOnly={busy} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {t.method}
              <select name="method" className={select} value={method} disabled={busy} onChange={(e) => setMethod(PAYMENT_METHODS.find((m) => m === e.target.value) ?? "cash")}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {t[m]}
                  </option>
                ))}
              </select>
            </label>
            {problem && (
              <div role="alert" className="text-sm text-destructive">
                {problem}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" className="h-10" disabled={busy} onClick={() => setOpen(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" className="h-10" disabled={busy}>
                {busy ? t.recording : t.record}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
