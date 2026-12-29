"use client"

import * as React from "react"
import { MapPin } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { ar } from "react-day-picker/locale"

import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { NumberStepper } from "@/components/atom/number-stepper"
import type {
  GuestKind,
  Guests,
  SearchDictionary,
} from "@/registry/bases/base/blocks/search-01/components/search-01"

export function PlacesPanel({
  dictionary,
  value,
  onSelect,
}: {
  dictionary: SearchDictionary["where"]
  value: string | null
  onSelect: (id: string) => void
}) {
  const [query, setQuery] = React.useState("")
  const needle = query.trim().toLocaleLowerCase()
  const places = dictionary.places.filter((place) =>
    `${place.name} ${place.detail}`.toLocaleLowerCase().includes(needle)
  )

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        aria-label={dictionary.label}
        placeholder={dictionary.placeholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-11 rounded-full px-4"
      />
      <p className="px-2 text-xs text-muted-foreground">{dictionary.suggestions}</p>
      <ul className="max-h-72 overflow-y-auto">
        {places.map((place) => (
          <li key={place.id}>
            <button
              type="button"
              aria-pressed={value === place.id}
              onClick={() => onSelect(place.id)}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-start outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-pressed:bg-muted"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl border bg-background">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{place.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{place.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {places.length === 0 && (
        <p role="status" className="py-6 text-center text-sm text-muted-foreground">
          {dictionary.empty}
        </p>
      )}
    </div>
  )
}

const noSubscribe = () => () => {}
const startOfToday = () => new Date().setHours(0, 0, 0, 0)

export function DatesPanel({
  lang,
  value,
  onValueChange,
  months,
}: {
  lang: "en" | "ar"
  value?: DateRange
  onValueChange: (range: DateRange | undefined) => void
  months: 1 | 2
}) {
  // Null on the server: a cached page must not bake in the day it was built.
  const today = React.useSyncExternalStore(noSubscribe, startOfToday, () => null)
  if (today === null) return <div className="h-80" />

  return (
    <Calendar
      mode="range"
      min={1}
      numberOfMonths={months}
      defaultMonth={value?.from}
      startMonth={new Date(today)}
      selected={value}
      onSelect={onValueChange}
      disabled={{ before: new Date(today) }}
      showOutsideDays={false}
      locale={lang === "ar" ? ar : undefined}
      dir={lang === "ar" ? "rtl" : "ltr"}
      formatters={{
        formatWeekdayName: (date) => date.toLocaleDateString(lang, { weekday: "narrow" }),
      }}
      // Drop the row rules that global table styles add.
      classNames={{ weekdays: "flex border-0", week: "mt-1 flex w-full border-0" }}
      className="mx-auto p-0 [--cell-size:--spacing(10)]"
    />
  )
}

const kinds: GuestKind[] = ["adults", "children", "infants", "pets"]
const limits: Record<GuestKind, number> = { adults: 16, children: 15, infants: 5, pets: 5 }

export function GuestsPanel({
  dictionary,
  value,
  onValueChange,
  className,
}: {
  dictionary: SearchDictionary["who"]
  value: Guests
  onValueChange: (guests: Guests) => void
  className?: string
}) {
  const accompanied = value.children + value.infants + value.pets > 0

  return (
    <ul className={cn("divide-y", className)}>
      {kinds.map((kind) => {
        const row = dictionary.rows[kind]
        return (
          <li key={kind} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div>
              <p className="font-medium">{row.label}</p>
              <p className="text-sm text-muted-foreground">{row.hint}</p>
            </div>
            <NumberStepper
              value={value[kind]}
              // Nobody travels without an adult.
              min={kind === "adults" && accompanied ? 1 : 0}
              max={limits[kind]}
              label={row.label}
              decrementLabel={`${dictionary.decrease} ${row.label}`}
              incrementLabel={`${dictionary.increase} ${row.label}`}
              onValueChange={(count) => {
                const next = { ...value, [kind]: count }
                if (kind !== "adults" && count > 0 && next.adults === 0) next.adults = 1
                onValueChange(next)
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}
