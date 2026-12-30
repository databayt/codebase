import * as React from "react"
import { Check, Clock, X } from "lucide-react"

import { cn } from "@/lib/utils"

import { fill, type QuizStrings } from "./dictionary"
import type { QuizAnswer, QuizQuestion, QuizResult } from "./types"

function answerLabel(question: QuizQuestion, value: QuizAnswer | undefined, t: QuizStrings) {
  if (value === undefined || value === "") return t.nothing
  if (typeof value === "boolean") return value ? t.yes : t.no
  if (question.type !== "single" && question.type !== "multiple") return String(value)
  const ids = Array.isArray(value) ? value : [value]
  const texts = question.choices.filter((c) => ids.includes(c.id)).map((c) => c.text)
  return texts.join(" · ") || t.nothing
}

const ICONS = { right: Check, wrong: X, waiting: Clock }

export function QuizResults({
  questions,
  answers,
  result,
  t,
}: {
  questions: QuizQuestion[]
  answers: Record<string, QuizAnswer>
  result: QuizResult
  t: QuizStrings
}) {
  return (
    <div data-slot="quiz-results" className="flex flex-col gap-3">
      <div tabIndex={-1} data-focus="results" className="rounded-xl border bg-card p-6 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="text-sm text-muted-foreground">{t.results}</div>
        <div className="mt-1 text-3xl font-semibold">{fill(t.score, { score: result.score, max: result.maxScore })}</div>
      </div>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {questions.map((question, i) => {
          const outcome = result.questions[question.id]
          const status = outcome?.status ?? "waiting"
          const Icon = ICONS[status]
          return (
            <li key={question.id} data-question={question.id} data-status={status} className="m-0 rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">{fill(t.question, { n: i + 1 })}</span>
                <span className={cn("flex items-center gap-1 font-medium", status === "wrong" && "text-destructive", status === "waiting" && "text-muted-foreground")}>
                  <Icon aria-hidden className="size-4" />
                  {t[status]}
                  {outcome?.points !== undefined && ` · ${fill(t.score, { score: outcome.points, max: question.points })}`}
                </span>
              </div>
              <div dir="auto" className="mt-2 font-semibold break-words whitespace-pre-wrap">
                {question.prompt}
              </div>
              <div className="mt-2 text-sm break-words">
                <span className="text-muted-foreground">{t.yourAnswer}: </span>
                <bdi>{answerLabel(question, answers[question.id], t)}</bdi>
              </div>
              {outcome?.explanation && (
                <div dir="auto" className="mt-2 rounded-lg bg-muted p-3 text-sm break-words whitespace-pre-wrap">
                  {outcome.explanation}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
