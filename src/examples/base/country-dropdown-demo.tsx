"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { CountryDropdown } from "@/components/atom/country-dropdown"

export default function CountryDropdownDemo() {
  const { lang } = useParams<{ lang: string }>()
  const [country, setCountry] = React.useState("RW")
  const ar = lang === "ar"

  return (
    <CountryDropdown
      value={country}
      onValueChange={setCountry}
      locale={lang}
      placeholder={ar ? "اختر الدولة" : undefined}
      searchPlaceholder={ar ? "ابحث عن دولة..." : undefined}
      emptyMessage={ar ? "لا توجد نتائج." : undefined}
      className="max-w-xs"
    />
  )
}
