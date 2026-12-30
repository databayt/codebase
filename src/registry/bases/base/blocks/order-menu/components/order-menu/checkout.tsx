"use client"

import * as React from "react"
import { CircleAlert, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { formatMoney, subtotalOf, type ResolvedLine } from "./cart"
import type { OrderMenuLang, OrderMenuStrings } from "./dictionary"
import { QuantityStepper } from "./item-sheet"

export type Fulfillment = "pickup" | "delivery"
export type OrderDetails = {
  name: string
  phone: string
  fulfillment: Fulfillment
  address: string
  note: string
}
export type DetailErrors = Partial<Record<"name" | "phone" | "address", boolean>>

type Props = {
  lines: ResolvedLine[]
  details: OrderDetails
  errors: DetailErrors
  fulfillments: Fulfillment[]
  deliveryFee: number
  busy: boolean
  /** Set after a failed attempt; an empty string means no message from the server. */
  failure: string | null
  currency: string
  lang: OrderMenuLang
  t: OrderMenuStrings
  onChange: (patch: Partial<OrderDetails>) => void
  onQuantity: (id: string, quantity: number) => void
  onSubmit: () => void
}

export function Checkout(props: Props) {
  const { lines, details, errors, busy, failure, t, onChange } = props
  const id = React.useId()
  const alert = React.useRef<HTMLDivElement>(null)
  const money = (value: number) => formatMoney(value, props.currency, props.lang)
  const blocked = lines.some((line) => line.problem)
  const subtotal = subtotalOf(lines)
  const fee = details.fulfillment === "delivery" ? props.deliveryFee : 0

  React.useEffect(() => {
    if (failure !== null) alert.current?.focus()
  }, [failure])

  const field = (key: "name" | "phone" | "address", label: string, error: string) => {
    const shared = {
      id: `${id}-${key}`,
      name: key,
      value: details[key],
      autoComplete: { name: "name", phone: "tel", address: "street-address" }[key],
      "aria-invalid": !!errors[key],
      "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange({ [key]: event.target.value }),
    }
    return (
      <div>
        <label htmlFor={shared.id} className="mb-1.5 block text-sm font-medium">
          {label}
        </label>
        {key === "address" ? (
          <Textarea {...shared} maxLength={200} className="text-base" />
        ) : (
          <Input
            {...shared}
            maxLength={60}
            type={key === "phone" ? "tel" : "text"}
            dir={key === "phone" ? "ltr" : undefined}
            className={cn("h-11 text-base", key === "phone" && "rtl:text-right")}
          />
        )}
        {errors[key] && (
          <div id={`${shared.id}-error`} className="mt-1 text-sm text-destructive">
            {error}
          </div>
        )}
      </div>
    )
  }

  return (
    <form
      noValidate
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        props.onSubmit()
        const form = event.currentTarget
        requestAnimationFrame(() =>
          form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()
        )
      }}
    >
      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-8">
        <ul className="m-0 list-none divide-y p-0">
          {lines.map(({ id: lineKey, line, item, options, total, problem }) => {
            const name = item?.name ?? t.goneName
            return (
              <li key={lineKey} className="m-0 py-3">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold break-words">{name}</div>
                    {options.length > 0 && (
                      <div className="text-sm text-muted-foreground">
                        {options.map((option) => option.name).join(" · ")}
                      </div>
                    )}
                    {line.note && (
                      <div className="text-sm break-words text-muted-foreground italic">
                        {line.note}
                      </div>
                    )}
                    {problem && (
                      <div className="text-sm font-medium text-destructive">
                        {{ gone: t.gone, soldOut: t.soldOut, options: t.optionsChanged }[problem]}
                      </div>
                    )}
                  </div>
                  {!problem && <bdi className="shrink-0 font-semibold">{money(total)}</bdi>}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  {problem ? (
                    <span />
                  ) : (
                    <QuantityStepper
                      value={line.quantity}
                      label={name}
                      t={t}
                      onChange={(quantity) => props.onQuantity(lineKey, quantity)}
                    />
                  )}
                  <Button
                    type="button"
                    variant={problem ? "outline" : "ghost"}
                    className="h-11"
                    aria-label={`${t.remove}: ${name}`}
                    onClick={() => props.onQuantity(lineKey, 0)}
                  >
                    {t.remove}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-lg font-semibold text-foreground">{t.details}</h3>
          {field("name", t.name, t.needName)}
          {field("phone", t.phone, t.needPhone)}
          {props.fulfillments.length > 1 && (
            <fieldset className="min-w-0">
              <legend className="mb-1.5 text-sm font-medium">{t.how}</legend>
              <div className="grid grid-cols-2 gap-2">
                {props.fulfillments.map((value) => (
                  <label
                    key={value}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-center font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      details.fulfillment === value && "border-primary bg-muted"
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-fulfillment`}
                      className="size-4 accent-primary"
                      checked={details.fulfillment === value}
                      onChange={() => onChange({ fulfillment: value })}
                    />
                    {t[value]}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {details.fulfillment === "delivery" && field("address", t.address, t.needAddress)}
          <div>
            <label htmlFor={`${id}-note`} className="mb-1.5 block text-sm font-medium">
              {t.orderNote}
            </label>
            <Textarea
              id={`${id}-note`}
              name="note"
              value={details.note}
              maxLength={280}
              className="text-base"
              onChange={(event) => onChange({ note: event.target.value })}
            />
          </div>
        </div>

        <dl className="m-0 space-y-1.5 rounded-xl border bg-card p-4">
          {[
            [t.subtotal, subtotal],
            ...(fee ? [[t.deliveryFee, fee] as const] : []),
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 text-sm">
              <dt>{label}</dt>
              <dd className="m-0">
                <bdi>{money(value as number)}</bdi>
              </dd>
            </div>
          ))}
          <div className="flex justify-between gap-3 text-lg font-bold">
            <dt>{t.total}</dt>
            <dd className="m-0" data-slot="order-total">
              <bdi>{money(subtotal + fee)}</bdi>
            </dd>
          </div>
        </dl>
      </fieldset>

      {blocked && (
        <div role="alert" className="mt-4 text-sm font-medium text-destructive">
          {t.blocked}
        </div>
      )}
      {failure !== null && (
        <div
          ref={alert}
          role="alert"
          tabIndex={-1}
          className="mt-4 flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive outline-none"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {failure || t.failed}
        </div>
      )}
      <Button type="submit" disabled={busy || blocked} className="mt-4 h-12 w-full rounded-full text-base">
        {busy && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
        {busy ? t.placing : t.place.replace("{price}", money(subtotal + fee))}
      </Button>
      <span role="status" className="sr-only">
        {busy ? t.placing : ""}
      </span>
    </form>
  )
}
