"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { PhoneInput } from "@/components/atom/phone-input"

export default function PhoneInputDemo() {
  const { lang } = useParams<{ lang: string }>()
  const [phone, setPhone] = React.useState("+249")

  return (
    <PhoneInput
      value={phone}
      onValueChange={setPhone}
      defaultCountry="SD"
      locale={lang}
      aria-label={lang === "ar" ? "رقم الهاتف" : "Phone number"}
      labels={
        lang === "ar" ? { selectCountry: "اختر الدولة", search: "ابحث عن دولة...", empty: "لا توجد نتائج." } : undefined
      }
      className="max-w-xs"
    />
  )
}
