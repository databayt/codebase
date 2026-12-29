"use client"

import { useParams } from "next/navigation"

import { Counter } from "@/components/atom/counter"

export default function CounterDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const locale = ar ? "ar-EG" : "en"
  const stats = [
    { value: 12500, prefix: "+", label: ar ? "مستخدم" : "Users" },
    { value: 98, suffix: ar ? "٪" : "%", label: ar ? "رضا" : "Satisfaction" },
    { value: 4.9, label: ar ? "التقييم" : "Rating" },
  ]

  return (
    <dl className="flex flex-wrap justify-center gap-10 text-center">
      {stats.map(({ label, ...stat }) => (
        <div key={label} className="flex flex-col-reverse gap-1">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-4xl font-semibold">
            <Counter {...stat} locale={locale} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
