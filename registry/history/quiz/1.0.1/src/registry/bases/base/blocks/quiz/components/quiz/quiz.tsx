"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ChevronLeft, ChevronRight, Flag } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { fill, QUIZ_DICTIONARY, type QuizLang, type QuizStrings } from "./dictionary"
import { QuizQuestionCard } from "./quiz-question"
import { QuizResults } from "./quiz-results"
import {
  answerToSend,
  type QuizAnswers,
  type QuizData,
  type QuizResult,
  type QuizSaveRequest,
  type QuizSaveResult,
  type QuizSubmitRequest,
  type QuizSubmitResult,
} from "./types"
import { useAttempt, useCountdown } from "./use-attempt"

export type QuizProps = {
  quiz: QuizData
  /** Answers already saved for this attempt. */
  answers?: QuizAnswers
  /** The instant the attempt closes, from your server (ISO 8601). */
  endsAt?: string | null
  /** Your server's clock at the moment it sent `endsAt`. */
  serverNow?: string
  /** Pass it for an attempt that is already in. */
  result?: QuizResult
  layout?: "one" | "all"
  onSave: (request: QuizSaveRequest) => Promise<QuizSaveResult>
  onSubmit: (request: QuizSubmitRequest) => Promise<QuizSubmitResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: QuizLang
  strings?: Partial<QuizStrings>
  className?: string
}

const NONE: QuizAnswers = {}

/** A new quiz id starts a new attempt; give two attempts at one quiz their own `key`. */
export function Quiz(props: QuizProps) {
  return <Attempt key={props.quiz.id} {...props} />
}

const clock = (ms: number) => {
  const all = Math.round(ms / 1000)
  const hours = Math.floor(all / 3600)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${hours ? `${hours}:` : ""}${pad(Math.floor(all / 60) % 60)}:${pad(all % 60)}`
}

function Attempt({
  quiz,
  answers = NONE,
  endsAt,
  serverNow,
  result: given,
  layout = "one",
  onSave,
  onSubmit,
  lang,
  strings,
  className,
}: QuizProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...QUIZ_DICTIONARY[locale], ...strings }
  const { questions } = quiz

  const attempt = useAttempt({
    quizId: quiz.id,
    answers,
    onSave,
    onSubmit,
    send: (id, value) => {
      const question = questions.find((q) => q.id === id)
      return question ? answerToSend(question, value) : null
    },
  })
  const { values, save, submit } = attempt
  const result = given ?? submit.result
  const left = useCountdown(result ? null : endsAt, serverNow, attempt.expire)

  const [index, setIndex] = React.useState(0)
  const [flags, setFlags] = React.useState<ReadonlySet<string>>(new Set())
  const [confirming, setConfirming] = React.useState(false)
  const current = Math.min(index, Math.max(0, questions.length - 1))
  const locked = submit.expired || submit.phase !== "open"
  const missing = questions.filter((q) => answerToSend(q, values[q.id]) === null)
  const flagged = questions.filter((q) => flags.has(q.id))
  const numberOf = (id: string) => questions.findIndex((q) => q.id === id) + 1

  const root = React.useRef<HTMLDivElement>(null)
  const focusNext = React.useRef("")
  React.useEffect(() => {
    const want = focusNext.current
    if (!want) return
    const target = root.current?.querySelector<HTMLElement>(want)
    if (!target) return
    focusNext.current = ""
    target.focus()
  })
  const done = !!submit.result
  React.useEffect(() => {
    if (done) root.current?.querySelector<HTMLElement>("[data-focus=results]")?.focus()
  }, [done])

  function goTo(i: number) {
    setIndex(i)
    setConfirming(false)
    focusNext.current = `[data-slot=quiz-question][data-question="${CSS.escape(questions[i].id)}"] [data-heading]`
  }

  const warning =
    left === null || !left ? "" : left <= 60_000 ? t.oneLeft : left <= 300_000 ? t.fiveLeft : ""
  const card = (i: number) => {
    const question = questions[i]
    return (
      <QuizQuestionCard
        key={question.id}
        question={question}
        number={i + 1}
        value={values[question.id]}
        flagged={flags.has(question.id)}
        disabled={locked}
        t={t}
        onChange={(value, typed) => {
          setConfirming(false)
          attempt.change(question.id, value, typed)
        }}
        onFlag={() =>
          setFlags((now) => {
            const next = new Set(now)
            if (!next.delete(question.id)) next.add(question.id)
            return next
          })
        }
      />
    )
  }

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="quiz"
      className={cn("flex w-full flex-col gap-4 p-4 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div role="heading" aria-level={2} dir="auto" className="text-xl font-semibold break-words">
            {quiz.title}
          </div>
          {quiz.instructions && !result && (
            <div dir="auto" className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">
              {quiz.instructions}
            </div>
          )}
        </div>
        {left !== null && !result && (
          <div data-slot="quiz-timer" className={cn("rounded-lg border px-3 py-2 text-sm", left <= 60_000 && "border-destructive text-destructive")}>
            {t.timeLeft} <span dir="ltr" className="font-semibold tabular-nums">{clock(left)}</span>
          </div>
        )}
      </div>
      <div role="status" className="sr-only">{result ? "" : warning}</div>

      {result ? (
        <QuizResults questions={questions} answers={values} result={result} t={t} />
      ) : !questions.length ? (
        <div className="rounded-xl border p-6 text-sm text-muted-foreground">{t.empty}</div>
      ) : (
        <>
          <ol aria-label={t.map} className="m-0 flex list-none flex-wrap gap-2 p-0">
            {questions.map((question, i) => {
              const has = answerToSend(question, values[question.id]) !== null
              const mark = flags.has(question.id)
              return (
                <li key={question.id} className="m-0">
                  <button
                    type="button"
                    data-map={i}
                    data-answered={has}
                    aria-current={layout === "one" && i === current ? "step" : undefined}
                    aria-label={[fill(t.question, { n: i + 1 }), has ? t.answered : t.unanswered, mark && t.flagged].filter(Boolean).join(", ")}
                    onClick={() => goTo(i)}
                    className={cn(
                      "relative flex size-10 items-center justify-center rounded-md border text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      has && "bg-primary text-primary-foreground",
                      "aria-[current=step]:ring-2 aria-[current=step]:ring-ring aria-[current=step]:ring-offset-2 aria-[current=step]:ring-offset-background"
                    )}
                  >
                    {i + 1}
                    {mark && <Flag aria-hidden className="absolute -end-1 -top-1 size-3.5 fill-destructive text-destructive" />}
                  </button>
                </li>
              )
            })}
          </ol>

          {layout === "one" ? card(current) : <div className="flex flex-col gap-4">{questions.map((_, i) => card(i))}</div>}

          {layout === "one" && (
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" className="h-10" disabled={!current} onClick={() => goTo(current - 1)}>
                <ChevronLeft aria-hidden className="rtl:rotate-180" />
                {t.previous}
              </Button>
              <span className="text-sm text-muted-foreground">{fill(t.of, { n: current + 1, total: questions.length })}</span>
              <Button type="button" variant="outline" className="h-10" disabled={current >= questions.length - 1} onClick={() => goTo(current + 1)}>
                {t.next}
                <ChevronRight aria-hidden className="rtl:rotate-180" />
              </Button>
            </div>
          )}

          {submit.expired && <div role="alert" className="text-sm font-medium text-destructive">{t.timeUp}</div>}
          {submit.failed && (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              {submit.error ?? t.sendFailed}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="status" data-slot="quiz-save" data-state={save.state} className="text-sm text-muted-foreground">
              {submit.phase === "sending"
                ? t.sending
                : save.state === "saving"
                  ? t.saving
                  : save.state === "saved"
                    ? t.saved
                    : save.state === "failed"
                      ? (save.error ?? t.unsaved)
                      : ""}
            </div>
            {!submit.expired && save.state === "failed" && (
              <Button type="button" variant="ghost" className="h-10" onClick={attempt.retry}>
                {t.retry}
              </Button>
            )}
            {submit.expired ? (
              submit.failed && (
                <Button type="button" className="ms-auto h-10" onClick={attempt.retry}>
                  {t.retry}
                </Button>
              )
            ) : (
              !confirming && (
                <Button
                  type="button"
                  data-focus="submit"
                  className="ms-auto h-10"
                  disabled={submit.phase !== "open"}
                  onClick={() => {
                    setConfirming(true)
                    focusNext.current = "[data-focus=confirm]"
                  }}
                >
                  {t.submit}
                </Button>
              )
            )}
          </div>

          {confirming && !locked && (
            <div role="group" aria-label={t.submit} data-slot="quiz-confirm" className="rounded-xl border bg-card p-4">
              <div className="text-sm font-medium">{missing.length ? t.confirmSome : t.confirmAll}</div>
              {!!missing.length && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {missing.map((q) => (
                    <Button key={q.id} type="button" variant="outline" className="h-10" onClick={() => goTo(numberOf(q.id) - 1)}>
                      {fill(t.question, { n: numberOf(q.id) })}
                    </Button>
                  ))}
                </div>
              )}
              {!!flagged.length && (
                <div className="mt-2 text-sm text-muted-foreground">
                  {fill(t.confirmFlagged, { list: flagged.map((q) => numberOf(q.id)).join(", ") })}
                </div>
              )}
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10"
                  onClick={() => {
                    setConfirming(false)
                    focusNext.current = "[data-focus=submit]"
                  }}
                >
                  {t.keep}
                </Button>
                <Button
                  type="button"
                  data-focus="confirm"
                  className="h-10"
                  onClick={() => {
                    setConfirming(false)
                    void attempt.finish("manual")
                  }}
                >
                  {t.confirm}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
