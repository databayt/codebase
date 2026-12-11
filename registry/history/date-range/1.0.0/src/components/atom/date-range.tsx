"use client"

import * as React from "react"
import { CalendarIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export type { DateRange }

export interface DateRangePickerProps {
  value?: DateRange
  onValueChange?: (range: DateRange | undefined) => void
  placeholder?: string
  /** BCP 47 locale used to format the trigger label, e.g. "en" or "ar". */
  locale?: string
  numberOfMonths?: number
  className?: string
}

/** Popover trigger plus a range Calendar; controlled via `value` or self-managed. */
export function DateRangePicker({
  value,
  onValueChange,
  placeholder = "Pick a date range",
  locale = "en",
  numberOfMonths = 2,
  className,
}: DateRangePickerProps) {
  const [internal, setInternal] = React.useState<DateRange | undefined>(value)
  const date = value ?? internal
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("w-full justify-start font-normal sm:w-72", !date?.from && "text-muted-foreground", className)}
          />
        }
      >
        <CalendarIcon className="size-4" />
        {date?.from ? (
          <span>
            {fmt.format(date.from)}
            {date.to && ` - ${fmt.format(date.to)}`}
          </span>
        ) : (
          <span>{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          defaultMonth={date?.from}
          selected={date}
          onSelect={(next) => {
            setInternal(next)
            onValueChange?.(next)
          }}
          numberOfMonths={numberOfMonths}
        />
      </PopoverContent>
    </Popover>
  )
}
