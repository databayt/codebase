"use client"

import { useParams } from "next/navigation"

import { Reveal } from "@/components/atom/reveal"

export default function RevealDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const items = ar ? ["تصميم", "بناء", "إطلاق"] : ["Design", "Build", "Launch"]

  return (
    <div className="grid w-full max-w-lg gap-4 sm:grid-cols-3">
      {items.map((item, i) => (
        <Reveal key={item} delay={i * 120} className="rounded-xl border bg-card p-6 text-center font-medium">
          {item}
        </Reveal>
      ))}
    </div>
  )
}
