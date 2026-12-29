"use client"

import { useParams } from "next/navigation"

import { ScrollWords } from "@/components/atom/scroll-words"

export default function ScrollWordsDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <ScrollWords
      className="max-w-xl"
      text={
        ar
          ? "كل واجهة جيدة تبدأ من أجزاء صغيرة، واضحة، يمكن الاعتماد عليها في كل مكان."
          : "Every good interface starts from small, clear parts that you can rely on everywhere."
      }
    />
  )
}
