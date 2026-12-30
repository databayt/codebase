"use client"

import * as React from "react"
import { Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { ListingStrings } from "./dictionary"
import { formatMoney, stayPrice, type Form } from "./logic"
import type { Choice, FieldErrors, FieldId, ListingData } from "./types"

export type SectionProps = {
  form: Form
  t: ListingStrings
  errors: FieldErrors
  edit: (patch: Partial<Form>) => void
}

const SELECT =
  "h-11 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: FieldId
  label: string
  error?: string
  hint?: string
  children: (props: Record<string, unknown>) => React.ReactNode
}) {
  const uid = React.useId()
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={uid} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id: uid,
        name: id,
        "data-field": id,
        "aria-invalid": !!error,
        "aria-describedby": error || hint ? `${uid}-note` : undefined,
      })}
      {(error || hint) && (
        <div
          id={`${uid}-note`}
          role={error ? "alert" : undefined}
          className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}
        >
          {error || hint}
        </div>
      )}
    </div>
  )
}

type TextKey = {
  [K in keyof Form]: Form[K] extends string ? K : never
}[keyof Form]

function Text({
  name,
  form,
  t,
  errors,
  edit,
  hint,
  area,
  ...input
}: SectionProps & {
  name: TextKey & FieldId
  hint?: string
  area?: boolean
  type?: string
  inputMode?: "decimal" | "numeric"
  maxLength?: number
}) {
  return (
    <Field id={name} label={t.fields[name]} error={errors[name]} hint={hint}>
      {(props) => {
        const shared = {
          ...props,
          value: form[name],
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            edit({ [name]: e.target.value }),
        }
        return area ? (
          <Textarea {...shared} rows={5} maxLength={input.maxLength} />
        ) : (
          <Input {...shared} {...input} className="h-11" />
        )
      }}
    </Field>
  )
}

export function Basics({ types, ...props }: SectionProps & { types: Choice[] }) {
  const { form, t, errors, edit } = props
  return (
    <>
      <Text {...props} name="title" maxLength={80} />
      <Text {...props} name="description" area maxLength={2000} />
      <Field id="type" label={t.fields.type} error={errors.type}>
        {(field) => (
          <select {...field} className={SELECT} value={form.type} onChange={(e) => edit({ type: e.target.value })}>
            <option value="">{t.choose}</option>
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        )}
      </Field>
    </>
  )
}

export function Place(props: SectionProps) {
  return (
    <>
      <div className="text-sm text-muted-foreground">{props.t.addressNote}</div>
      <Text {...props} name="street" />
      <div className="grid gap-4 sm:grid-cols-2">
        {(["city", "region", "postcode", "country"] as const).map((name) => (
          <Text key={name} {...props} name={name} />
        ))}
      </div>
    </>
  )
}

export function Rooms({ form, t, errors, edit }: SectionProps) {
  const least = { guests: 1, bedrooms: 0, beds: 1, bathrooms: 0 }
  return (
    <>
      {(["guests", "bedrooms", "beds", "bathrooms"] as const).map((name) => {
        const step = (by: number) =>
          edit({ [name]: Math.min(50, Math.max(least[name], form[name] + by)) })
        return (
          <div key={name}>
            <div
              role="group"
              aria-label={t.fields[name]}
              data-field={name}
              tabIndex={-1}
              className="flex items-center justify-between gap-3 rounded-lg border p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="text-sm font-medium">{t.fields[name]}</span>
              <span className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="size-11 rounded-full aria-disabled:opacity-40"
                  aria-label={`${t.less}: ${t.fields[name]}`}
                  aria-disabled={form[name] <= least[name]}
                  onClick={() => step(-1)}
                >
                  <Minus aria-hidden />
                </Button>
                <output data-value={name} className="min-w-6 text-center tabular-nums">
                  {form[name]}
                </output>
                <Button
                  type="button"
                  variant="outline"
                  className="size-11 rounded-full aria-disabled:opacity-40"
                  aria-label={`${t.more}: ${t.fields[name]}`}
                  aria-disabled={form[name] >= 50}
                  onClick={() => step(1)}
                >
                  <Plus aria-hidden />
                </Button>
              </span>
            </div>
            {errors[name] && (
              <div role="alert" className="mt-1 text-xs text-destructive">
                {errors[name]}
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

export function Amenities({ form, t, errors, edit, amenities }: SectionProps & { amenities: Choice[] }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{t.fields.amenities}</legend>
      {errors.amenities && (
        <div role="alert" className="mb-2 text-xs text-destructive">
          {errors.amenities}
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {amenities.map((choice, i) => (
          <label
            key={choice.id}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-muted"
          >
            <input
              type="checkbox"
              data-field={i === 0 ? "amenities" : undefined}
              checked={form.amenities.includes(choice.id)}
              onChange={(e) =>
                edit({
                  amenities: e.target.checked
                    ? [...form.amenities, choice.id]
                    : form.amenities.filter((id) => id !== choice.id),
                })
              }
              className="size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0 break-words">{choice.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Price({
  data,
  currency,
  lang,
  ...props
}: SectionProps & { data: ListingData; currency: string; lang: string }) {
  const { t } = props
  const money = (minor: number) => formatMoney(minor, currency, lang)
  return (
    <>
      <Text {...props} name="price" inputMode="decimal" hint={t.priceHint} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text {...props} name="weeklyDiscount" inputMode="numeric" hint={t.discountHint} />
        <Text {...props} name="monthlyDiscount" inputMode="numeric" />
      </div>
      <Text {...props} name="minNights" inputMode="numeric" />
      {data.price !== null && (
        <div className="rounded-xl border bg-muted p-3">
          <div className="mb-2 text-sm font-semibold">{t.example}</div>
          {[1, 7, 28].map((nights) => {
            const { full, percent, total } = stayPrice(data, nights)
            return (
              <div key={nights} data-example={nights} className="flex flex-wrap justify-between gap-2 py-1 text-sm">
                <span>{t.forNights.replace("{n}", String(nights))}</span>
                <span className="flex flex-wrap items-center gap-2">
                  {total < full && (
                    <>
                      <span className="text-xs text-muted-foreground">
                        {t.percentOff.replace("{n}", String(percent))}
                      </span>
                      <del className="text-muted-foreground">
                        <bdi>{money(full)}</bdi>
                      </del>
                    </>
                  )}
                  <bdi className="font-semibold">{money(total)}</bdi>
                </span>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

export function Rules(props: SectionProps) {
  const { form, t, errors, edit } = props
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text {...props} name="arriveAfter" type="time" />
        <Text {...props} name="leaveBefore" type="time" />
      </div>
      {(["pets", "smoking", "parties"] as const).map((name) => (
        <div key={name}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              data-field={name}
              checked={form[name]}
              onChange={(e) => edit({ [name]: e.target.checked })}
              className="size-4 accent-primary"
            />
            {t.fields[name]}
          </label>
          {errors[name] && (
            <div role="alert" className="text-xs text-destructive">
              {errors[name]}
            </div>
          )}
        </div>
      ))}
      <Text {...props} name="houseRules" area maxLength={1000} />
    </>
  )
}
