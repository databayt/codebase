"use client"

import { useParams } from "next/navigation"

import { FlipCard } from "@/components/atom/flip-card"

export default function FlipCardDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <FlipCard
      className="max-w-xs"
      front={
        <>
          <span className="text-4xl font-light text-muted-foreground">01</span>
          <span className="mt-auto text-xl font-semibold">{ar ? "التخطيط" : "Planning"}</span>
        </>
      }
      back={
        <span className="leading-relaxed">
          {ar
            ? "نبدأ بفهم الهدف، ثم نرسم أقصر طريق للوصول إليه."
            : "We start from the goal, then draw the shortest way to reach it."}
        </span>
      }
    />
  )
}
