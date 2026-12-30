"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Printer } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { INVOICE_DICTIONARY, type InvoiceLang, type InvoiceStrings } from "./dictionary"
import { contentOf, readForm, toForm, type InvoiceForm } from "./form"
import { InvoiceDocument, PrintCopy, TotalsRows } from "./invoice-document"
import { InvoiceEditor } from "./invoice-editor"
import {
  InvoicePayments,
  usePayments,
  type Payment,
  type PaymentRequest,
  type PaymentResult,
} from "./invoice-payments"
import { currencyDigits, newKey, type InvoiceData } from "./money"

export type SaveRequest = {
  invoice: InvoiceData
  intent: "draft" | "issue"
  /** The same on every retry of the same content. */
  idempotencyKey: string
  /** The total on screen: compare it, never store it as sent. */
  shownTotal: number
}
export type SaveResult = { ok: true; id: string; number?: string } | { ok: false; error?: string }

export type InvoiceProps = {
  invoice: InvoiceData
  kind?: "invoice" | "quote"
  /** ISO 4217 code. */
  currency: string
  /** IANA name. Decides which day a payment is dated by default. */
  timeZone: string
  onSave: (request: SaveRequest) => Promise<SaveResult>
  payments?: Payment[]
  onRecordPayment?: (request: PaymentRequest) => Promise<PaymentResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: InvoiceLang
  strings?: Partial<InvoiceStrings>
  className?: string
}

const NONE: Payment[] = []

export function Invoice({
  invoice,
  kind = "invoice",
  currency,
  timeZone,
  onSave,
  payments,
  onRecordPayment,
  lang,
  strings,
  className,
}: InvoiceProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...INVOICE_DICTIONARY[locale], ...strings }
  const places = currencyDigits(currency)

  // When the app's invoice changes it replaces what is on screen. `epoch` marks
  // a different record, so that a late answer about the old one is dropped.
  // `known` is the content the app already has: a refresh that only brings that
  // back, as after a save, leaves what was typed since alone.
  const seen = JSON.stringify(invoice)
  const [state, setState] = React.useState(() => {
    const form = toForm(invoice, places)
    return { seen, id: invoice.id, epoch: 0, form, known: contentOf(form) }
  })
  if (state.seen !== seen) {
    const other = !invoice.id || state.id !== invoice.id
    const theirs = toForm(invoice, places)
    const known = contentOf(theirs)
    const { id, status, number } = theirs
    setState({
      seen,
      id: invoice.id,
      epoch: state.epoch + (other ? 1 : 0),
      form: !other && known === state.known ? { ...state.form, id, status, number } : theirs,
      known,
    })
  }
  const { form, epoch } = state

  const [ui, setUi] = React.useState({
    epoch: 0,
    busy: "" as "" | "draft" | "issue",
    attempted: "" as "" | "draft" | "issue",
    confirming: false,
    preview: false,
    failure: "",
    notice: "",
  })
  if (ui.epoch !== epoch) {
    setUi({ epoch, busy: "", attempted: "", confirming: false, preview: false, failure: "", notice: "" })
  }
  const patchUi = (patch: Partial<typeof ui>) => setUi((now) => ({ ...now, ...patch }))

  const issued = form.status === "issued"
  const { data, totals, bad } = readForm(form, places, ui.attempted === "issue")
  const money = usePayments(payments ?? NONE, epoch)
  const takesMoney = kind === "invoice" && issued && !!(payments || onRecordPayment)

  const running = React.useRef(-1)
  const current = React.useRef(epoch)
  React.useEffect(() => {
    current.current = epoch
  }, [epoch])
  const attempt = React.useRef<{ print: string; key: string } | null>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLDivElement>(null)
  const issueButton = React.useRef<HTMLButtonElement>(null)
  const focusNext = React.useRef("")
  React.useEffect(() => {
    const want = focusNext.current
    if (!want) return
    focusNext.current = ""
    if (want === "invalid") root.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()
    else if (want === "heading") heading.current?.focus()
    else if (want === "issue") issueButton.current?.focus()
    else root.current?.querySelector<HTMLElement>(`[data-focus=${want}]`)?.focus()
  })

  /** False, with the fields marked, when the form cannot be sent. */
  function ready(intent: "draft" | "issue") {
    const check = readForm(form, places, intent === "issue")
    if (!check.bad.size) return check
    focusNext.current = "invalid"
    patchUi({ attempted: intent, confirming: false, failure: "", notice: "" })
    return null
  }

  async function send(intent: "draft" | "issue") {
    if (running.current === epoch) return
    const check = ready(intent)
    if (!check) return
    const print = JSON.stringify([intent, check.data])
    if (attempt.current?.print !== print) attempt.current = { print, key: newKey() }

    running.current = epoch
    patchUi({ busy: intent, attempted: intent, failure: "", notice: "" })
    let result: SaveResult
    try {
      result = await onSave({
        invoice: { ...check.data, status: intent === "issue" ? "issued" : "draft" },
        intent,
        idempotencyKey: attempt.current.key,
        shownTotal: check.totals.total,
      })
    } catch {
      result = { ok: false }
    }
    if (current.current !== epoch) return
    running.current = -1
    if (!result.ok) {
      focusNext.current = "failure"
      return patchUi({ busy: "", confirming: false, failure: result.error ?? t.failed })
    }
    attempt.current = null
    const { id, number } = result
    setState((now) => ({
      ...now,
      id,
      known: contentOf(toForm(check.data, places)),
      form: {
        ...now.form,
        id,
        number: number ?? now.form.number,
        status: intent === "issue" ? "issued" : "draft",
      },
    }))
    if (intent === "issue") focusNext.current = "heading"
    patchUi({ busy: "", attempted: "", confirming: false, preview: false, notice: intent === "issue" ? t.done : t.saved })
  }

  const document_ = {
    invoice: data,
    totals,
    kind,
    currency,
    lang: locale,
    t,
    paid: takesMoney ? money.paid : undefined,
  }
  const why = totals.tooLarge ? t.tooLarge : bad.has("discount") ? t.discountHigh : bad.size && ui.attempted ? t.fix : ""

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="invoice"
      className={cn("flex w-full flex-col gap-4 p-4 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
          {kind === "quote" ? t.quote : t.invoice} <bdi>{form.number}</bdi>
          <span className="ms-2 rounded-full border px-2 py-0.5 text-xs font-medium">
            {issued ? t.issued : t.draft}
          </span>
        </div>
        <div className="flex gap-2">
          {!issued && (
            <Button
              type="button"
              variant="ghost"
              className="h-10"
              aria-pressed={ui.preview}
              onClick={() => patchUi({ preview: !ui.preview })}
            >
              {ui.preview ? t.edit : t.preview}
            </Button>
          )}
          <Button type="button" variant="outline" className="h-10" onClick={() => window.print()}>
            <Printer aria-hidden />
            {t.print}
          </Button>
        </div>
      </div>

      {issued || ui.preview ? (
        <div className="rounded-xl border bg-card p-4 sm:p-8">
          <InvoiceDocument {...document_} />
        </div>
      ) : (
        <fieldset disabled={!!ui.busy} className="m-0 min-w-0 border-0 p-0">
          <InvoiceEditor
            form={form}
            totals={totals}
            bad={bad}
            kind={kind}
            currency={currency}
            lang={locale}
            t={t}
            onChange={(patch: Partial<InvoiceForm>) => {
              setState((now) => ({ ...now, form: { ...now.form, ...patch } }))
              if (ui.failure || ui.notice) patchUi({ failure: "", notice: "" })
            }}
          />
          <div data-slot="invoice-summary" className="ms-auto mt-6 max-w-sm rounded-xl border bg-card p-4">
            <TotalsRows {...document_} />
          </div>
        </fieldset>
      )}

      {ui.failure && (
        <div role="alert" tabIndex={-1} data-focus="failure" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {ui.failure}
        </div>
      )}
      {!issued && why && (
        <div role="alert" className="text-sm text-destructive">
          {why}
        </div>
      )}
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {ui.busy ? (ui.busy === "issue" ? t.issuing : t.saving) : ui.notice}
      </div>

      {!issued &&
        (ui.confirming ? (
          <div role="group" aria-label={t.issue} className="flex flex-wrap items-center justify-end gap-2">
            <span className="me-auto text-sm font-medium">{t.confirmIssue}</span>
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={!!ui.busy}
              onClick={() => {
                focusNext.current = "issue"
                patchUi({ confirming: false })
              }}
            >
              {t.keepEditing}
            </Button>
            <Button type="button" className="h-10" data-focus="confirm" disabled={!!ui.busy} onClick={() => send("issue")}>
              {t.confirm}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" className="h-10" disabled={!!ui.busy} onClick={() => send("draft")}>
              {t.save}
            </Button>
            <Button
              ref={issueButton}
              type="button"
              className="h-10"
              disabled={!!ui.busy}
              onClick={() => {
                if (!ready("issue")) return
                focusNext.current = "confirm"
                patchUi({ confirming: true, attempted: "issue", failure: "", notice: "" })
              }}
            >
              {t.issue}
            </Button>
          </div>
        ))}

      {takesMoney && (
        <InvoicePayments
          key={epoch}
          invoiceId={form.id ?? ""}
          payments={money.list}
          balance={totals.total - money.paid}
          currency={currency}
          timeZone={timeZone}
          lang={locale}
          t={t}
          onRecord={form.id ? onRecordPayment : undefined}
          onRecorded={money.add}
        />
      )}
      <PrintCopy {...document_} />
    </div>
  )
}
