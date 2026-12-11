"use client"

import * as React from "react"
import { CalendarIcon, ChevronLeftIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export interface MonthYearPickerProps {
  value?: Date
  onValueChange?: (date: Date) => void
  placeholder?: string
  /** BCP 47 locale used for month names, e.g. "en" or "ar". */
  locale?: string
  /** Latest selectable month. Defaults to no limit. */
  maxDate?: Date
  /** Earliest selectable month. Defaults to no limit. */
  minDate?: Date
  previousYearLabel?: string
  nextYearLabel?: string
  className?: string
}

function monthNames(locale: string) {
  const fmt = new Intl.DateTimeFormat(locale, { month: "short" })
  return Array.from({ length: 12 }, (_, m) => fmt.format(new Date(2000, m, 1)))
}

/** Popover grid for picking a month and year. Emits the first day of the month. */
export function MonthYearPicker({
  value,
  onValueChange,
  placeholder = "Pick month and year",
  locale = "en",
  maxDate,
  minDate,
  previousYearLabel = "Previous year",
  nextYearLabel = "Next year",
  className,
}: MonthYearPickerProps) {
  const [year, setYear] = React.useState(value?.getFullYear() ?? new Date().getFullYear())
  const months = React.useMemo(() => monthNames(locale), [locale])
  const label = value
    ? new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(value)
    : null

  const isDisabled = (m: number) => {
    const key = year * 12 + m
    if (maxDate && key > maxDate.getFullYear() * 12 + maxDate.getMonth()) return true
    if (minDate && key < minDate.getFullYear() * 12 + minDate.getMonth()) return true
    return false
  }

  const canNext = !maxDate || year < maxDate.getFullYear()
  const canPrev = !minDate || year > minDate.getFullYear()

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("w-full justify-start font-normal", !value && "text-muted-foreground", className)}
          />
        }
      >
        <CalendarIcon className="size-4" />
        {label ?? <span>{placeholder}</span>}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-3 p-3">
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={previousYearLabel}
            disabled={!canPrev}
            onClick={() => setYear((y) => y - 1)}
          >
            <ChevronLeftIcon className="rtl:rotate-180" />
          </Button>
          <span className="text-sm font-medium tabular-nums">{year}</span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={nextYearLabel}
            disabled={!canNext}
            onClick={() => setYear((y) => y + 1)}
          >
            <ChevronLeftIcon className="rotate-180 rtl:rotate-0" />
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {months.map((name, m) => {
            const selected = value?.getFullYear() === year && value.getMonth() === m
            return (
              <Button
                key={m}
                variant={selected ? "secondary" : "ghost"}
                size="sm"
                disabled={isDisabled(m)}
                aria-pressed={selected}
                onClick={() => onValueChange?.(new Date(year, m, 1))}
              >
                {name}
              </Button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
