"use client"

import { useParams } from "next/navigation"

import { BookCover } from "@/components/atom/book-cover"

export default function BookCoverDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <div className="grid w-full max-w-md grid-cols-3 gap-6">
      <BookCover title={ar ? "رحلة النهر" : "The River Journey"} author={ar ? "سارة علي" : "Sara Ali"} color="#1d4ed8" />
      <BookCover title={ar ? "حديقة القمر" : "Garden of the Moon"} author={ar ? "عمر حسن" : "Omar Hassan"} color="#b45309" />
      <BookCover title={ar ? "مبادئ التصميم" : "Principles of Design"} />
    </div>
  )
}
