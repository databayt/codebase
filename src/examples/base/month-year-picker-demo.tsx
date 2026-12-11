"use client"

import * as React from "react"

import { MonthYearPicker } from "@/components/atom/month-year-picker"

export default function MonthYearPickerDemo() {
  const [date, setDate] = React.useState<Date>()

  return (
    <div className="w-full max-w-xs">
      <MonthYearPicker value={date} onValueChange={setDate} maxDate={new Date()} />
    </div>
  )
}
