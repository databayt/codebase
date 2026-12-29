"use client"

import { useParams } from "next/navigation"

import { BlurInText } from "@/components/atom/blur-in-text"

export default function BlurInTextDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <BlurInText className="text-center text-4xl font-bold tracking-tight text-balance md:text-5xl">
      {ar ? "ابنِ أسرع، معاً" : "Build faster, together"}
    </BlurInText>
  )
}
