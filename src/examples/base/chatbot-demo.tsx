"use client"

import { useParams } from "next/navigation"

import {
  Chatbot,
  type SendChat,
} from "@/registry/bases/base/blocks/chatbot/components/chatbot"

const TEXT = {
  en: {
    intro: "Open the assistant with the button in the corner.",
    suggestions: ["How do I water a new plant?", "What should I cook tonight?"],
    answer:
      "Here is a **simple start**:\n\n- Check what you already have\n- Pick one small step\n- Try it today\n\nThis is a preview, so every answer is the same.",
  },
  ar: {
    intro: "افتح المساعد من الزر في الزاوية.",
    suggestions: ["كيف أسقي نبتة جديدة؟", "ماذا أطبخ الليلة؟"],
    answer:
      "إليك **بداية بسيطة**:\n\n- راجع ما عندك\n- اختر خطوة صغيرة\n- جرّبها اليوم\n\nهذه معاينة، لذلك كل الردود متشابهة.",
  },
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default function ChatbotDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]

  // Stands in for your server: it yields the answer a word at a time.
  const send: SendChat = async function* (_, { signal }) {
    await wait(500)
    for (const word of t.answer.split(" ")) {
      if (signal.aborted) return
      await wait(60)
      yield `${word} `
    }
  }

  return (
    // The transform keeps the fixed launcher and panel inside the preview box.
    <div className="h-[22rem] w-full transform-gpu overflow-hidden p-6 text-muted-foreground">
      {t.intro}
      <Chatbot send={send} suggestions={t.suggestions} />
    </div>
  )
}
