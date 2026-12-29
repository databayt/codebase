"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import type { DateRange } from "react-day-picker"
import { ar as arLocale } from "react-day-picker/locale"

import { AvailabilityCalendar, type AvailabilityCalendarLabels } from "@/components/atom/availability-calendar"

const arabic: AvailabilityCalendarLabels = {
  empty: "اختر التواريخ",
  hint: "أضف تواريخك لمعرفة السعر الدقيق",
  nights: (n) => (n === 1 ? "ليلة واحدة" : n === 2 ? "ليلتان" : n <= 10 ? `${n} ليالٍ` : `${n} ليلة`),
  clear: "مسح التواريخ",
}

export default function AvailabilityCalendarDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const [range, setRange] = React.useState<DateRange>()
  const [blockedDates] = React.useState(() => {
    const now = new Date()
    return [9, 10, 11].map((days) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days))
  })

  return (
    <AvailabilityCalendar
      value={range}
      onValueChange={setRange}
      blockedDates={blockedDates}
      locale={ar ? arLocale : undefined}
      dir={ar ? "rtl" : "ltr"}
      labels={ar ? arabic : undefined}
    />
  )
}
