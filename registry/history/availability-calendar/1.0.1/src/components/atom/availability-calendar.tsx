"use client"

import * as React from "react"
import type { DateRange, Locale } from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"

export type AvailabilityCalendarLabels = {
  empty: string
  hint: string
  nights: (nights: number) => string
  clear: string
}

const defaultLabels: AvailabilityCalendarLabels = {
  empty: "Select dates",
  hint: "Add your dates to see the exact price",
  nights: (nights) => (nights === 1 ? "1 night" : `${nights} nights`),
  clear: "Clear dates",
}

export interface AvailabilityCalendarProps {
  value?: DateRange
  onValueChange: (range: DateRange | undefined) => void
  /** Struck through; a range cannot cross them. */
  blockedDates?: Date[]
  numberOfMonths?: number
  /** A react-day-picker locale, e.g. `ar` from "react-day-picker/locale". */
  locale?: Locale
  dir?: "ltr" | "rtl"
  labels?: Partial<AvailabilityCalendarLabels>
  className?: string
}

const DAY = 86_400_000
const noSubscribe = () => () => {}
const startOfToday = () => new Date().setHours(0, 0, 0, 0)
const utcDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** Inline booking calendar: pick a stay, see the nights, with taken days blocked. */
export function AvailabilityCalendar({
  value,
  onValueChange,
  blockedDates = [],
  numberOfMonths = 2,
  locale,
  dir,
  labels,
  className,
}: AvailabilityCalendarProps) {
  // Null on the server: a cached page must not bake in the day it was built.
  const today = React.useSyncExternalStore(noSubscribe, startOfToday, () => null)
  const t = { ...defaultLabels, ...labels }
  const { from, to } = value ?? {}
  const nights = from && to ? Math.round((utcDay(to) - utcDay(from)) / DAY) : 0
  const format = new Intl.DateTimeFormat(locale?.code ?? "en", { dateStyle: "medium" })

  return (
    <section className={cn("@container w-full", className)}>
      <h3 className="text-xl font-semibold tracking-tight">{nights > 0 ? t.nights(nights) : t.empty}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {from && to && nights > 0 ? `${format.format(from)} – ${format.format(to)}` : t.hint}
      </p>
      <div className="mt-4 min-h-80">
        {today !== null && (
          <Calendar
            mode="range"
            min={1}
            excludeDisabled
            showOutsideDays={false}
            numberOfMonths={numberOfMonths}
            startMonth={new Date(today)}
            defaultMonth={from}
            selected={value}
            onSelect={onValueChange}
            disabled={[{ before: new Date(today) }, ...blockedDates]}
            modifiers={{ blocked: blockedDates }}
            modifiersClassNames={{ blocked: "line-through" }}
            locale={locale}
            dir={dir}
            formatters={{
              // Full weekday words stretch the cells in some locales.
              formatWeekdayName: (date) => date.toLocaleDateString(locale?.code ?? "en", { weekday: "narrow" }),
            }}
            // Side by side only when the container, not the viewport, has room.
            classNames={{
              months: "relative flex w-fit flex-col gap-6 @min-[600px]:flex-row",
              month: "flex w-fit flex-col gap-4",
              // A site's own table styles would draw a line under every row.
              weekdays: "flex border-0",
              week: "mt-2 flex w-full border-0",
            }}
            className="max-w-full p-0 [--cell-size:--spacing(10)]"
          />
        )}
      </div>
      <div>
        <Button
          type="button"
          variant="link"
          size="sm"
          disabled={!from}
          onClick={() => onValueChange(undefined)}
          className="px-0"
        >
          {t.clear}
        </Button>
      </div>
    </section>
  )
}
