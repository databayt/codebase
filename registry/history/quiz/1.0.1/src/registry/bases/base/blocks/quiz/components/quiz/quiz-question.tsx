"use client"

import * as React from "react"
import { Flag } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { fill, type QuizStrings } from "./dictionary"
import { numberText, type QuizAnswer, type QuizQuestion } from "./types"

export function QuizQuestionCard({
  question,
  number,
  value,
  flagged,
  disabled,
  t,
  onChange,
  onFlag,
}: {
  question: QuizQuestion
  number: number
  value?: QuizAnswer
  flagged: boolean
  disabled: boolean
  t: QuizStrings
  onChange: (value: QuizAnswer, typed: boolean) => void
  onFlag: () => void
}) {
  const id = React.useId()
  const several = question.type === "multiple"
  const picked = Array.isArray(value) ? value : []
  const text = typeof value === "string" ? value : ""
  const badNumber = question.type === "number" && !!text.trim() && !numberText(text)
  type Option = { key: string; label: string; on: boolean; pick: (on: boolean) => QuizAnswer }
  const options: Option[] | null =
    question.type === "single" || question.type === "multiple"
      ? question.choices.map((c) => ({
          key: c.id,
          label: c.text,
          on: several ? picked.includes(c.id) : value === c.id,
          pick: (on: boolean): QuizAnswer =>
            !several ? c.id : on ? [...picked, c.id] : picked.filter((p) => p !== c.id),
        }))
      : question.type === "truefalse"
        ? [true, false].map((b) => ({ key: String(b), label: b ? t.yes : t.no, on: value === b, pick: (): QuizAnswer => b }))
        : null

  return (
    <div data-slot="quiz-question" data-question={question.id} className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div tabIndex={-1} data-heading className="rounded-sm text-sm font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {fill(t.question, { n: number })} · {fill(t.points, { n: question.points })}
        </div>
        <Button type="button" variant={flagged ? "secondary" : "ghost"} className="h-10" aria-pressed={flagged} onClick={onFlag}>
          <Flag aria-hidden className={cn(flagged && "fill-current")} />
          {flagged ? t.flagged : t.flag}
        </Button>
      </div>
      <fieldset disabled={disabled} aria-labelledby={`${id}-prompt`} className="m-0 mt-3 min-w-0 border-0 p-0">
        <div id={`${id}-prompt`} dir="auto" className="text-base font-semibold break-words whitespace-pre-wrap">
          {question.prompt}
        </div>
        {options ? (
          <div className="mt-4 flex flex-col gap-2">
            {question.type !== "truefalse" && (
              <div className="text-sm text-muted-foreground">{several ? t.chooseMany : t.choose}</div>
            )}
            {options.map((option) => (
              <label
                key={option.key}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 has-checked:border-primary has-checked:bg-primary/5 has-disabled:cursor-default has-disabled:opacity-70"
              >
                <input
                  type={several ? "checkbox" : "radio"}
                  name={id}
                  checked={option.on}
                  onChange={(event) => onChange(option.pick(event.target.checked), false)}
                  className="size-4 shrink-0 accent-primary"
                />
                <span dir="auto" className="min-w-0 break-words">
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <Input
              aria-label={question.type === "number" ? t.typeNumber : t.typeText}
              placeholder={question.type === "number" ? t.typeNumber : t.typeText}
              dir={question.type === "number" ? "ltr" : "auto"}
              inputMode={question.type === "number" ? "decimal" : "text"}
              maxLength={question.type === "number" ? 30 : 500}
              autoComplete="off"
              aria-invalid={badNumber || undefined}
              aria-describedby={badNumber ? `${id}-bad` : undefined}
              value={text}
              onChange={(event) => onChange(event.target.value, true)}
              className={cn("h-11", question.type === "number" && "max-w-48")}
            />
            {badNumber && (
              <div id={`${id}-bad`} className="mt-1 text-sm text-destructive">
                {t.badNumber}
              </div>
            )}
          </div>
        )}
      </fieldset>
    </div>
  )
}
