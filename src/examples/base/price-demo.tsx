"use client"

import { useParams } from "next/navigation"

import { Price } from "@/components/atom/price"

export default function PriceDemo() {
  const { lang } = useParams<{ lang: string }>()
  const compareAtLabel = lang === "ar" ? "كان" : undefined

  return (
    <div className="flex flex-col items-center gap-4 text-2xl font-semibold">
      <Price amount={49} compareAt={65.5} locale={lang} compareAtLabel={compareAtLabel} />
      <Price amount={4000} currency="RWF" locale={lang} />
      <Price amount={1250.75} currency="SAR" locale={lang} />
    </div>
  )
}
