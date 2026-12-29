"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { StarRating } from "@/components/atom/star-rating"

export default function StarRatingDemo() {
  const { lang } = useParams<{ lang: string }>()
  const [rating, setRating] = React.useState(3)
  const getLabel = lang === "ar" ? (value: number, max: number) => `${value} من ${max}` : undefined

  return (
    <div className="flex flex-col items-center gap-6">
      <StarRating value={4.3} count={1280} locale={lang} getLabel={getLabel} />
      <StarRating value={rating} onValueChange={setRating} size="lg" getLabel={getLabel} />
    </div>
  )
}
