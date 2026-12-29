"use client"

import { useParams } from "next/navigation"

import { LaurelRating } from "@/components/atom/laurel-rating"

export default function LaurelRatingDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <LaurelRating
      value="4.9"
      title={ar ? "الأعلى تقييماً" : "Top rated"}
      description={ar ? "من الأفضل حسب التقييمات والمراجعات" : "One of the best, based on ratings and reviews"}
    />
  )
}
