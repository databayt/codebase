"use client"

import { useParams } from "next/navigation"

import { EncryptedText } from "@/components/atom/encrypted-text"

export default function EncryptedTextDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <EncryptedText
      text={ar ? "أهلاً بك في المكتبة" : "Welcome to the library"}
      className="text-2xl font-semibold"
    />
  )
}
