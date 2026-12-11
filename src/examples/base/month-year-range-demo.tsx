"use client"

import * as React from "react"

import { MonthYearRangePicker, type MonthYearRangeValue } from "@/components/atom/month-year-range"

export default function MonthYearRangeDemo() {
  const [range, setRange] = React.useState<MonthYearRangeValue>({})

  return (
    <div className="w-full max-w-sm">
      <MonthYearRangePicker value={range} onValueChange={setRange} maxDate={new Date()} />
    </div>
  )
}
