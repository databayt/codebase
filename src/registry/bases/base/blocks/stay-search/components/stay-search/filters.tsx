"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { StayStrings } from "./dictionary"
import { currencyDigits, parsePrice, priceText } from "./money"
import { filterCount } from "./query"
import type { Choice, StayQuery } from "./types"

type Props = {
  query: StayQuery
  t: StayStrings
  currency: string
  types: Choice[]
  amenities: Choice[]
  onChange: (patch: Partial<StayQuery>) => void
  onClear: () => void
}

function PriceRange({ query, t, currency, onChange }: Props) {
  const places = currencyDigits(currency)
  const id = React.useId()
  const applied = `${query.priceMin}:${query.priceMax}`
  const fresh = () => ({
    applied,
    min: priceText(query.priceMin, places),
    max: priceText(query.priceMax, places),
    error: "",
  })
  const [draft, setDraft] = React.useState(fresh)
  // What is being typed stays until the applied range itself changes.
  if (draft.applied !== applied) setDraft(fresh())

  function apply(event: React.FormEvent) {
    event.preventDefault()
    const read = (raw: string) => (raw.trim() ? parsePrice(raw, places) : undefined)
    const priceMin = read(draft.min)
    const priceMax = read(draft.max)
    let error = ""
    if (priceMin === null || priceMax === null) error = t.badPrice
    else if (priceMin !== undefined && priceMax !== undefined && priceMax < priceMin)
      error = t.badRange
    setDraft((now) => ({ ...now, error }))
    if (!error) onChange({ priceMin: priceMin ?? undefined, priceMax: priceMax ?? undefined })
  }

  return (
    <form onSubmit={apply} noValidate>
      <fieldset className="min-w-0">
        <legend className="mb-2 font-semibold">{t.price}</legend>
        <div className="flex gap-2">
          {(["min", "max"] as const).map((end) => (
            <label key={end} className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
              {t[end]}
              <Input
                name={end}
                inputMode="decimal"
                dir="ltr"
                className="h-10"
                value={draft[end]}
                aria-invalid={!!draft.error}
                aria-describedby={draft.error ? id : undefined}
                onChange={(e) => setDraft({ ...draft, [end]: e.target.value, error: "" })}
              />
            </label>
          ))}
        </div>
        {draft.error && (
          <div id={id} role="alert" className="mt-1 text-xs text-destructive">
            {draft.error}
          </div>
        )}
        <Button type="submit" variant="outline" className="mt-2 h-10 w-full">
          {t.apply}
        </Button>
      </fieldset>
    </form>
  )
}

export function Filters(props: Props) {
  const { query, t, types, amenities, onChange, onClear } = props
  const count = filterCount(query)

  function checks(name: "types" | "amenities", legend: string, choices: Choice[]) {
    if (!choices.length) return null
    return (
      <fieldset className="min-w-0">
        <legend className="mb-1 font-semibold">{legend}</legend>
        {choices.map((choice) => (
          <label key={choice.id} className="flex min-h-10 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              value={choice.id}
              checked={query[name].includes(choice.id)}
              onChange={(e) =>
                onChange({
                  [name]: e.target.checked
                    ? [...query[name], choice.id]
                    : query[name].filter((v) => v !== choice.id),
                })
              }
              className="size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0 break-words">{choice.label}</span>
          </label>
        ))}
      </fieldset>
    )
  }

  return (
    <div className="flex flex-col gap-5 text-sm">
      {count > 0 && (
        <Button type="button" variant="ghost" className="h-10 self-start" onClick={onClear}>
          {t.clear}
        </Button>
      )}
      <PriceRange {...props} />
      {checks("types", t.type, types)}
      <label className="flex flex-col gap-1">
        <span className="font-semibold">{t.bedrooms}</span>
        <select
          name="bedrooms"
          value={query.bedrooms}
          onChange={(e) => onChange({ bedrooms: Number(e.target.value) })}
          className="h-10 rounded-md border border-input bg-background px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value={0}>{t.any}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}+
            </option>
          ))}
        </select>
      </label>
      {checks("amenities", t.amenities, amenities)}
    </div>
  )
}
