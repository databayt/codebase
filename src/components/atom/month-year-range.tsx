"use client"

import * as React from "react"
import { CalendarIcon, ChevronLeftIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export type MonthYearRangeValue = {
  from?: Date
  to?: Date
}

export interface MonthYearRangePickerProps {
  value?: MonthYearRangeValue
  onValueChange?: (range: MonthYearRangeValue) => void
  placeholder?: string
  fromLabel?: string
  toLabel?: string
  /** BCP 47 locale used for month names, e.g. "en" or "ar". */
  locale?: string
  /** Latest selectable month for the "to" side. Defaults to no limit. */
  maxDate?: Date
  previousYearLabel?: string
  nextYearLabel?: string
  className?: string
}

function monthNames(locale: string) {
  const fmt = new Intl.DateTimeFormat(locale, { month: "short" })
  return Array.from({ length: 12 }, (_, m) => fmt.format(new Date(2000, m, 1)))
}

/** Popover with two month grids (from / to). Emits first day of "from" and last day of "to". */
export function MonthYearRangePicker({
  value,
  onValueChange,
  placeholder = "Pick a period",
  fromLabel = "From",
  toLabel = "To",
  locale = "en",
  maxDate,
  previousYearLabel = "Previous year",
  nextYearLabel = "Next year",
  className,
}: MonthYearRangePickerProps) {
  const thisYear = new Date().getFullYear()
  const [open, setOpen] = React.useState(false)
  const [range, setRange] = React.useState<MonthYearRangeValue>(value ?? {})
  const [fromYear, setFromYear] = React.useState(value?.from?.getFullYear() ?? thisYear - 1)
  const [toYear, setToYear] = React.useState(value?.to?.getFullYear() ?? thisYear)
  const picked = React.useRef(new Set<"from" | "to">())
  const months = React.useMemo(() => monthNames(locale), [locale])

  const fmt = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" })

  const update = (key: "from" | "to", date: Date) => {
    const next = { ...range, [key]: date }
    setRange(next)
    onValueChange?.(next)
    picked.current.add(key)
    if (picked.current.size === 2) setOpen(false)
  }

  const select = (key: "from" | "to", m: number) => {
    if (key === "from") update("from", new Date(fromYear, m, 1))
    else update("to", new Date(toYear, m + 1, 0))
  }

  const toDisabled = (m: number) =>
    !!maxDate && toYear * 12 + m > maxDate.getFullYear() * 12 + maxDate.getMonth()

  const renderGrid = (side: "from" | "to", year: number) => {
    const setYear = side === "from" ? setFromYear : setToYear
    const current = range[side]
    return (
      <div key={side} className="flex flex-1 flex-col gap-3">
        <div className="flex items-center justify-between">
          <Button variant="outline" size="icon-sm" aria-label={previousYearLabel} onClick={() => setYear((y) => y - 1)}>
            <ChevronLeftIcon className="rtl:rotate-180" />
          </Button>
          <span className="text-sm font-medium tabular-nums">
            {side === "from" ? fromLabel : toLabel} {year}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={nextYearLabel}
            disabled={side === "to" && !!maxDate && year >= maxDate.getFullYear()}
            onClick={() => setYear((y) => y + 1)}
          >
            <ChevronLeftIcon className="rotate-180 rtl:rotate-0" />
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {months.map((name, m) => {
            const selected = current?.getFullYear() === year && current.getMonth() === m
            return (
              <Button
                key={m}
                variant={selected ? "secondary" : "ghost"}
                size="sm"
                disabled={side === "to" && toDisabled(m)}
                aria-pressed={selected}
                onClick={() => select(side, m)}
              >
                {name}
              </Button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) picked.current.clear()
        setOpen(next)
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start font-normal",
              !range.from && !range.to && "text-muted-foreground",
              className
            )}
          />
        }
      >
        <CalendarIcon className="size-4" />
        {range.from || range.to ? (
          <span>
            {range.from && fmt.format(range.from)}
            {range.from && range.to && " - "}
            {range.to && fmt.format(range.to)}
          </span>
        ) : (
          <span>{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-4 p-3 sm:flex-row">
        {renderGrid("from", fromYear)}
        {renderGrid("to", toYear)}
      </PopoverContent>
    </Popover>
  )
}
