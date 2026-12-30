"use client"

import * as React from "react"
import { CircleAlert, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { MAX_QUANTITY, type ResolvedLine } from "./catalog"
import type { ShopStrings } from "./dictionary"
import { Picture, Stepper } from "./parts"

export type DeliveryOption = {
  id: string
  name: string
  /** In minor units. */
  fee: number
  detail?: string
  /** Set to false for collection, so no address is asked. */
  needsAddress?: boolean
}
export type PaymentOption = { id: string; name: string; detail?: string }

export type CheckoutFields = {
  name: string
  phone: string
  email: string
  city: string
  address: string
  note: string
  /** null until the shopper picks, which shows the first option. */
  delivery: string | null
  payment: string | null
}
export type FieldError = "name" | "phone" | "email" | "city" | "address" | "delivery" | "payment"

/** Accepts Arabic and Persian digits, spaces and dashes. */
export function normalizePhone(raw: string): string | null {
  const phone = raw
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf))
    .replace(/[\s().-]/g, "")
  return /^\+?\d{7,15}$/.test(phone) ? phone : null
}

type Props = {
  lines: ResolvedLine[]
  fields: CheckoutFields
  errors: Partial<Record<FieldError, boolean>>
  deliveries: DeliveryOption[]
  payments: PaymentOption[]
  delivery?: DeliveryOption
  payment?: PaymentOption
  busy: boolean
  /** Set after a failed try; empty when the server gave no message. */
  failure: string | null
  money: (value: number) => string
  t: ShopStrings
  onChange: (patch: Partial<CheckoutFields>) => void
  onQuantity: (id: string, quantity: number) => void
  onSubmit: () => void
}

export function Checkout(props: Props) {
  const { lines, fields, errors, busy, failure, money, t, delivery, payment, onChange } = props
  const id = React.useId()
  const alert = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (failure !== null) alert.current?.focus()
  }, [failure])

  const blocked = lines.some((line) => line.problem)
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0)
  const fee = delivery?.fee ?? 0

  const field = (
    key: "name" | "phone" | "email" | "city" | "address" | "note",
    label: string,
    error: string,
    extra: React.InputHTMLAttributes<HTMLInputElement>
  ) => {
    const invalid = key !== "note" && !!errors[key]
    const shared = {
      id: `${id}-${key}`,
      name: key,
      value: fields[key],
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `${id}-${key}-error` : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange({ [key]: event.target.value }),
    }
    return (
      <div className="min-w-0">
        <label htmlFor={shared.id} className="mb-1.5 block text-sm font-medium">
          {label}
        </label>
        {key === "note" ? (
          <Textarea {...shared} maxLength={300} className="text-base" />
        ) : (
          <Input {...extra} {...shared} className="h-11 text-base" />
        )}
        {invalid && (
          <div id={`${shared.id}-error`} className="mt-1 text-sm text-destructive">
            {error}
          </div>
        )}
      </div>
    )
  }

  const options = (
    key: "delivery" | "payment",
    legend: string,
    list: { id: string; name: string; detail?: string; fee?: number }[],
    chosen: string | undefined,
    error: string
  ) => (
    <fieldset
      aria-invalid={!!errors[key] || undefined}
      tabIndex={errors[key] ? -1 : undefined}
      className="m-0 min-w-0 border-0 p-0"
    >
      <legend className="mb-2 p-0 font-semibold">{legend}</legend>
      <div className="flex flex-col gap-2">
        {list.map((option) => (
          <label
            key={option.id}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-checked:border-primary"
          >
            <input
              type="radio"
              name={`${id}-${key}`}
              value={option.id}
              checked={chosen === option.id}
              onChange={() => onChange({ [key]: option.id })}
              className="size-4 accent-primary"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-medium break-words">{option.name}</span>
              {option.detail && (
                <span className="block text-sm break-words text-muted-foreground">{option.detail}</span>
              )}
            </span>
            {option.fee !== undefined && (
              <bdi className="shrink-0 text-sm">{option.fee ? money(option.fee) : t.free}</bdi>
            )}
          </label>
        ))}
      </div>
      {errors[key] && <div className="mt-1 text-sm text-destructive">{error}</div>}
    </fieldset>
  )

  return (
    <form
      noValidate
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        props.onSubmit()
        const form = event.currentTarget
        requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
      }}
    >
      <fieldset disabled={busy} className="m-0 grid min-w-0 items-start gap-8 border-0 p-0 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <ul className="m-0 list-none divide-y p-0">
            {lines.map(({ id: key, line, product, variant, total, problem, priceChanged }) => {
              const name = product?.name ?? line.productId
              const picked = (product?.axes ?? [])
                .map((axis) => axis.values.find((v) => v.id === variant?.values?.[axis.id])?.name)
                .filter(Boolean)
                .join(" · ")
              return (
                <li key={key} data-slot="shop-line" className="m-0 flex gap-3 py-3">
                  <Picture src={product?.images?.[0]} className="size-16 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <div className="min-w-0 font-semibold break-words">{name}</div>
                      {!problem && <bdi className="shrink-0 font-semibold">{money(total)}</bdi>}
                    </div>
                    {picked && <div className="text-sm text-muted-foreground">{picked}</div>}
                    {problem && (
                      <div className="text-sm font-medium text-destructive">
                        {problem === "gone"
                          ? t.gone
                          : problem === "soldOut"
                            ? t.lineSoldOut
                            : t.tooMany.replace("{n}", String(variant!.stock))}
                      </div>
                    )}
                    {priceChanged && !problem && <div className="text-sm font-medium">{t.priceChanged}</div>}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      {problem === "tooMany" ? (
                        <Button type="button" variant="outline" className="h-11" onClick={() => props.onQuantity(key, variant!.stock)}>
                          {t.useStock.replace("{n}", String(variant!.stock))}
                        </Button>
                      ) : problem ? (
                        <span />
                      ) : (
                        <Stepper
                          value={line.quantity}
                          max={Math.min(variant!.stock, MAX_QUANTITY)}
                          name={name}
                          t={t}
                          onChange={(quantity) => props.onQuantity(key, quantity)}
                        />
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-11"
                        aria-label={`${t.remove}: ${name}`}
                        onClick={() => props.onQuantity(key, 0)}
                      >
                        {t.remove}
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <dl className="m-0 flex flex-col gap-1 border-t pt-3">
            {[
              [t.subtotal, money(subtotal)],
              [t.fee, fee ? money(fee) : t.free],
              [t.total, money(subtotal + fee)],
            ].map(([label, value], i) => (
              <div key={label} data-slot={i === 2 ? "shop-total" : undefined} className="flex justify-between gap-3 last:text-lg last:font-bold">
                <dt>{label}</dt>
                <dd className="m-0">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="font-semibold">{t.contact}</div>
            {field("name", t.fullName, t.badName, { autoComplete: "name", maxLength: 80 })}
            {field("phone", t.phone, t.badPhone, { type: "tel", autoComplete: "tel", dir: "ltr", maxLength: 25 })}
            {field("email", t.email, t.badEmail, { type: "email", autoComplete: "email", dir: "ltr", maxLength: 120 })}
          </div>
          {options("delivery", t.delivery, props.deliveries, delivery?.id, t.badDelivery)}
          {delivery && delivery.needsAddress !== false && (
            <div className="flex flex-col gap-3">
              {field("city", t.city, t.badCity, { autoComplete: "address-level2", maxLength: 80 })}
              {field("address", t.address, t.badAddress, { autoComplete: "street-address", maxLength: 200 })}
            </div>
          )}
          {options("payment", t.payment, props.payments, payment?.id, t.badPayment)}
          {field("note", t.note, "", {})}

          {(failure !== null || blocked) && (
            <div
              ref={alert}
              role="alert"
              tabIndex={-1}
              className="flex gap-2 rounded-lg border border-destructive p-3 text-sm text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <CircleAlert className="size-5 shrink-0" aria-hidden />
              <span className="min-w-0 break-words">{blocked ? t.blocked : failure || t.failed}</span>
            </div>
          )}
          <Button type="submit" className="h-12 text-base" disabled={blocked || busy}>
            {busy && <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />}
            {busy ? t.placing : t.place}
          </Button>
          <span role="status" className="sr-only">
            {busy ? t.placing : ""}
          </span>
        </div>
      </fieldset>
    </form>
  )
}
