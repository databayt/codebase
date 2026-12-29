"use client"

import * as React from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { NumberStepper } from "@/components/atom/number-stepper"
import { Price } from "@/components/atom/price"
import type { ListingDictionary } from "@/registry/bases/base/blocks/listing-01/components/listing-01"

const DAY = 86_400_000
const utcDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** Nights, fees and formatted dates for the chosen stay. */
export function quote(range: DateRange | undefined, price: ListingDictionary["price"], lang: "en" | "ar") {
  const { from, to } = range ?? {}
  const nights = from && to ? Math.round((utcDay(to) - utcDay(from)) / DAY) : 0
  const stay = nights * price.nightly
  const service = Math.round(stay * price.serviceRate)
  const format = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric" })
  return {
    nights,
    stay,
    service,
    total: nights ? stay + price.cleaning + service : 0,
    from: from && format.format(from),
    to: to && format.format(to),
  }
}

export type Quote = ReturnType<typeof quote>

export function nightsLabel(nights: number, forms: ListingDictionary["calendar"]["nights"], lang: string) {
  return (forms[new Intl.PluralRules(lang).select(nights)] ?? forms.other).replace("{count}", String(nights))
}

export function GuestsField({
  dictionary,
  value,
  onValueChange,
}: {
  dictionary: ListingDictionary["reserve"]
  value: number
  onValueChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium">{dictionary.guests}</span>
      <NumberStepper
        value={value}
        onValueChange={onValueChange}
        min={1}
        max={dictionary.maxGuests}
        label={dictionary.guests}
        decrementLabel={dictionary.fewer}
        incrementLabel={dictionary.more}
      />
    </div>
  )
}

type ReserveProps = {
  dictionary: ListingDictionary
  lang: "en" | "ar"
  quote: Quote
  onPickDates: () => void
  onAction: () => void
}

function Amount({ value, dictionary, lang }: { value: number; dictionary: ListingDictionary; lang: string }) {
  return <Price amount={value} currency={dictionary.price.currency} locale={lang} />
}

export function ReserveCard({
  dictionary,
  lang,
  quote,
  onPickDates,
  onAction,
  guests,
  onGuestsChange,
}: ReserveProps & { guests: number; onGuestsChange: (value: number) => void }) {
  const { reserve, price } = dictionary
  const amount = (value: number) => <Amount value={value} dictionary={dictionary} lang={lang} />
  const lines = [
    { label: nightsLabel(quote.nights, dictionary.calendar.nights, lang), value: quote.stay },
    { label: reserve.cleaning, value: price.cleaning },
    { label: reserve.service, value: quote.service },
  ]

  return (
    <div className="rounded-2xl border bg-card p-6 text-card-foreground shadow-xl">
      <p className="text-muted-foreground">
        <span className="text-2xl font-semibold text-foreground">{amount(price.nightly)}</span> {reserve.perNight}
      </p>
      <div className="mt-4 grid grid-cols-2 divide-x overflow-hidden rounded-xl border rtl:divide-x-reverse">
        {(["from", "to"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={onPickDates}
            className="p-3 text-start outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <span className="block text-xs font-semibold">{reserve[key]}</span>
            <span className="block text-sm text-muted-foreground">{quote[key] ?? reserve.addDate}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        <GuestsField dictionary={reserve} value={guests} onValueChange={onGuestsChange} />
      </div>
      <Button type="button" onClick={onAction} className="mt-5 h-12 w-full text-base">
        {quote.nights ? reserve.action : reserve.check}
      </Button>
      {quote.nights > 0 && (
        <dl className="mt-5 flex flex-col gap-3 text-sm">
          {lines.map((line) => (
            <div key={line.label} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{line.label}</dt>
              <dd>{amount(line.value)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
            <dt>{reserve.total}</dt>
            <dd>{amount(quote.total)}</dd>
          </div>
        </dl>
      )}
    </div>
  )
}

export function ReserveBar({ dictionary, lang, quote, onPickDates, onAction }: ReserveProps) {
  const { reserve, price } = dictionary

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="min-w-0">
        <p className="text-sm">
          <span className="text-base font-semibold">
            <Amount value={quote.total || price.nightly} dictionary={dictionary} lang={lang} />
          </span>{" "}
          {quote.total ? reserve.total : reserve.perNight}
        </p>
        <button
          type="button"
          onClick={onPickDates}
          className="max-w-full truncate rounded-sm py-2.5 text-sm underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {quote.nights ? `${quote.from} – ${quote.to}` : reserve.addDate}
        </button>
      </div>
      <Button type="button" onClick={onAction} className="h-12 shrink-0 px-6 text-base">
        {quote.nights ? reserve.action : reserve.check}
      </Button>
    </div>
  )
}
