"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  QuizBuilder,
  type QuizDraft,
} from "@/registry/bases/base/blocks/quiz-builder/components/quiz-builder"

const TEXT = {
  en: {
    title: "Looking after houseplants",
    instructions: "A short check for new members of the plant corner.",
    prompt: "How should you tell that a pot needs water?",
    choices: ["Feel the soil with a finger", "Water it every hour", "Wait for the leaves to drop"],
    second: "Most cacti like to stand in water.",
  },
  ar: {
    title: "العناية بنباتات المنزل",
    instructions: "مراجعة قصيرة للأعضاء الجدد في ركن النباتات.",
    prompt: "كيف تعرف أن الأصيص يحتاج إلى الماء؟",
    choices: ["تتحسس التربة بإصبعك", "تسقيه كل ساعة", "تنتظر حتى تسقط أوراقه"],
    second: "أغلب نباتات الصبار تحب أن تبقى في الماء.",
  },
}

// Stands in for a server action.
async function save() {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { ok: true as const, id: "plants" }
}

export default function QuizBuilderDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const quiz: QuizDraft = {
    status: "draft",
    title: t.title,
    instructions: t.instructions,
    timeLimitMinutes: 10,
    questions: [
      {
        id: "q1",
        type: "single",
        prompt: t.prompt,
        points: 2,
        explanation: "",
        choices: t.choices.map((text, i) => ({ id: `c${i}`, text })),
        correctChoiceIds: ["c0"],
      },
      { id: "q2", type: "truefalse", prompt: t.second, points: 1, explanation: "", correct: false },
    ],
  }
  return <QuizBuilder quiz={quiz} onSave={save} />
}
