"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Quiz,
  type QuizData,
  type QuizOutcome,
  type QuizSubmitRequest,
} from "@/registry/bases/base/blocks/quiz/components/quiz"

const TEXT = {
  en: {
    title: "Bicycle care check",
    instructions: "Five short questions about keeping a bicycle safe to ride.",
    single: ["Which part do you oil to keep pedalling smooth?", "The chain", "The brake pads", "The saddle"],
    multiple: ["Which of these should you look at before a ride?", "Tyre pressure", "Brakes", "The colour of the frame"],
    truefalse: "A tyre with a deep cut is fine as long as it holds air.",
    text: "Name the tool that puts air into a tyre.",
    number: "How many wheels does a tandem bicycle have?",
    why: ["Oil on brake pads stops them gripping.", "Check what stops you and what carries you.", "A deep cut can burst without warning."],
  },
  ar: {
    title: "مراجعة العناية بالدراجة",
    instructions: "خمسة أسئلة قصيرة عن إبقاء الدراجة آمنة للركوب.",
    single: ["أي جزء تزيّته ليبقى التبديل سلسًا؟", "السلسلة", "وسادات المكابح", "المقعد"],
    multiple: ["أيّ مما يلي تفحصه قبل الركوب؟", "ضغط الإطارين", "المكابح", "لون الهيكل"],
    truefalse: "الإطار المشقوق شقًا عميقًا صالح ما دام يحبس الهواء.",
    text: "ما الأداة التي تنفخ بها الإطار؟",
    number: "كم عجلة في الدراجة ذات المقعدين؟",
    why: ["الزيت على وسادات المكابح يمنعها من الإمساك.", "افحص ما يوقفك وما يحملك.", "الشق العميق قد ينفجر فجأة."],
  },
}

// These stand in for your server. The right answers live only there.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

async function save() {
  await wait()
  return { ok: true as const }
}

export default function QuizDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  // A real app sends both instants from the server; here the browser is the server.
  const [now] = React.useState(() => {
    let at = ""
    return () => (at ||= new Date().toISOString())
  })
  const serverNow = React.useSyncExternalStore(() => () => {}, now, () => "")
  const endsAt = serverNow ? new Date(Date.parse(serverNow) + 10 * 60_000).toISOString() : null

  const choices = (texts: string[]) => texts.map((text, i) => ({ id: `c${i}`, text }))
  const quiz: QuizData = {
    id: `bicycle-${lang}`,
    title: t.title,
    instructions: t.instructions,
    questions: [
      { id: "q1", type: "single", points: 2, prompt: t.single[0], choices: choices(t.single.slice(1)) },
      { id: "q2", type: "multiple", points: 2, prompt: t.multiple[0], choices: choices(t.multiple.slice(1)) },
      { id: "q3", type: "truefalse", points: 1, prompt: t.truefalse },
      { id: "q4", type: "text", points: 3, prompt: t.text },
      { id: "q5", type: "number", points: 2, prompt: t.number },
    ],
  }

  async function submit({ answers }: QuizSubmitRequest) {
    await wait()
    const mark = (right: boolean, points: number, explanation?: string): QuizOutcome => ({
      status: right ? "right" : "wrong",
      points: right ? points : 0,
      explanation,
    })
    const questions: Record<string, QuizOutcome> = {
      q1: mark(answers.q1 === "c0", 2, t.why[0]),
      q2: mark(String(answers.q2) === "c0,c1", 2, t.why[1]),
      q3: mark(answers.q3 === false, 1, t.why[2]),
      q4: { status: "waiting" },
      q5: mark(Number(answers.q5) === 2, 2),
    }
    const score = Object.values(questions).reduce((sum, q) => sum + (q.points ?? 0), 0)
    return { ok: true as const, result: { score, maxScore: 10, questions } }
  }

  return <Quiz quiz={quiz} endsAt={endsAt} serverNow={serverNow || undefined} onSave={save} onSubmit={submit} />
}
