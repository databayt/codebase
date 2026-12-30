"use client"

import * as React from "react"
import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import type { InvoiceLang, InvoiceStrings } from "./dictionary"
import type { InvoiceForm } from "./form"
import { formatMoney, MAX_LINES, MAX_TAXES, newKey, type Totals } from "./money"

type Props = {
  form: InvoiceForm
  totals: Totals
  bad: Set<string>
  kind: "invoice" | "quote"
  currency: string
  lang: InvoiceLang
  t: InvoiceStrings
  onChange: (patch: Partial<InvoiceForm>) => void
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className ?? ""}`}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

export function InvoiceEditor({ form, totals, bad, kind, currency, lang, t, onChange }: Props) {
  const box = React.useRef<HTMLDivElement>(null)
  // Where focus goes once a row was added or removed.
  const next = React.useRef("")
  React.useEffect(() => {
    if (!next.current) return
    box.current?.querySelector<HTMLElement>(next.current)?.focus()
    next.current = ""
  }, [form.lines.length, form.taxes.length])

  const amount = { inputMode: "decimal" as const, autoComplete: "off", dir: "ltr", className: "h-10 text-end" }
  const invalid = (key: string) => ({ "aria-invalid": bad.has(key) || undefined })
  const editLine = (id: string, patch: Partial<InvoiceForm["lines"][number]>) =>
    onChange({ lines: form.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)) })
  const editTax = (id: string, patch: Partial<InvoiceForm["taxes"][number]>) =>
    onChange({ taxes: form.taxes.map((tax) => (tax.id === id ? { ...tax, ...patch } : tax)) })

  return (
    <div ref={box} className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t.number}>
          <Input className="h-10" value={form.number} placeholder={t.numberLater} maxLength={40} onChange={(e) => onChange({ number: e.target.value })} />
        </Field>
        <Field label={t.issueDate}>
          <Input className="h-10" type="date" value={form.issueDate} {...invalid("issueDate")} onChange={(e) => onChange({ issueDate: e.target.value })} />
        </Field>
        <Field label={kind === "quote" ? t.validUntil : t.dueDate}>
          <Input className="h-10" type="date" value={form.dueDate} {...invalid("dueDate")} onChange={(e) => onChange({ dueDate: e.target.value })} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {(["seller", "customer"] as const).map((side) => (
          <fieldset key={side} className="m-0 flex min-w-0 flex-col gap-2 rounded-lg border p-3">
            <legend className="px-1 text-sm font-semibold">{side === "seller" ? t.from : t.to}</legend>
            <Field label={t.name}>
              <Input className="h-10" value={form[side].name} maxLength={200} {...invalid(side)} onChange={(e) => onChange({ [side]: { ...form[side], name: e.target.value } })} />
            </Field>
            <Field label={t.details}>
              <Textarea value={form[side].details} maxLength={1000} onChange={(e) => onChange({ [side]: { ...form[side], details: e.target.value } })} />
            </Field>
          </fieldset>
        ))}
      </div>

      <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-sm font-semibold">{t.lines}</legend>
        {form.lines.map((line, i) => (
          <div
            key={line.id}
            role="group"
            aria-label={t.line.replace("{n}", String(i + 1))}
            className="grid grid-cols-2 items-end gap-2 rounded-lg border p-3 md:grid-cols-[minmax(0,1fr)_6rem_8rem_8rem_auto]"
          >
            <Field label={t.description} className="col-span-2 md:col-span-1">
              <Input className="h-10" data-description={line.id} value={line.description} maxLength={500} {...invalid(`description:${line.id}`)} onChange={(e) => editLine(line.id, { description: e.target.value })} />
            </Field>
            <Field label={t.quantity}>
              <Input {...amount} value={line.quantity} {...invalid(`quantity:${line.id}`)} onChange={(e) => editLine(line.id, { quantity: e.target.value })} />
            </Field>
            <Field label={t.unitPrice}>
              <Input {...amount} value={line.unitPrice} {...invalid(`price:${line.id}`)} onChange={(e) => editLine(line.id, { unitPrice: e.target.value })} />
            </Field>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{t.amount}</span>
              <div className="flex h-10 items-center justify-end font-medium break-all">
                <bdi>{formatMoney(totals.tooLarge ? 0 : totals.lines[i], currency, lang)}</bdi>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="size-10 justify-self-end"
              aria-label={t.removeLine.replace("{n}", String(i + 1))}
              onClick={() => {
                const other = form.lines[i + 1] ?? form.lines[i - 1]
                next.current = other ? `[data-description="${CSS.escape(other.id)}"]` : "[data-add-line]"
                onChange({ lines: form.lines.filter((l) => l.id !== line.id) })
              }}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="h-10 self-start"
          data-add-line=""
          disabled={form.lines.length >= MAX_LINES}
          {...invalid("lines")}
          onClick={() => {
            const id = newKey()
            next.current = `[data-description="${id}"]`
            onChange({ lines: [...form.lines, { id, description: "", quantity: "1", unitPrice: "" }] })
          }}
        >
          <Plus aria-hidden />
          {t.addLine}
        </Button>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="mb-2 text-sm font-semibold">{t.taxes}</legend>
          {form.taxes.map((tax, i) => (
            <div key={tax.id} className="grid grid-cols-[minmax(0,1fr)_5rem_auto] items-end gap-2">
              <Field label={t.taxName}>
                <Input className="h-10" data-tax={tax.id} value={tax.name} maxLength={60} onChange={(e) => editTax(tax.id, { name: e.target.value })} />
              </Field>
              <Field label={t.taxRate}>
                <Input {...amount} value={tax.rate} {...invalid(`rate:${tax.id}`)} onChange={(e) => editTax(tax.id, { rate: e.target.value })} />
              </Field>
              <Button
                type="button"
                variant="ghost"
                className="size-10"
                aria-label={t.removeTax.replace("{n}", String(i + 1))}
                onClick={() => {
                  next.current = "[data-add-tax]"
                  onChange({ taxes: form.taxes.filter((x) => x.id !== tax.id) })
                }}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap items-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-10"
              data-add-tax=""
              disabled={form.taxes.length >= MAX_TAXES}
              onClick={() => {
                const id = newKey()
                next.current = `[data-tax="${id}"]`
                onChange({ taxes: [...form.taxes, { id, name: "", rate: "" }] })
              }}
            >
              <Plus aria-hidden />
              {t.addTax}
            </Button>
            <Field label={t.pricesTax}>
              <select
                name="taxMode"
                value={form.taxMode}
                onChange={(e) => onChange({ taxMode: e.target.value === "inclusive" ? "inclusive" : "exclusive" })}
                className="h-10 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="exclusive">{t.exclusive}</option>
                <option value="inclusive">{t.inclusive}</option>
              </select>
            </Field>
          </div>
          <Field label={t.discount} className="max-w-48">
            <Input {...amount} name="discount" value={form.discount} {...invalid("discount")} onChange={(e) => onChange({ discount: e.target.value })} />
          </Field>
        </fieldset>
        <Field label={t.notes}>
          <Textarea className="min-h-28" value={form.notes} maxLength={2000} onChange={(e) => onChange({ notes: e.target.value })} />
        </Field>
      </div>
    </div>
  )
}
