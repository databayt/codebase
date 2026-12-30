"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { fill, type BuilderStrings } from "./dictionary"
import { changeType, MAX_CHOICES, newKey, QUESTION_TYPES, type FormQuestion, type QuestionType } from "./model"

export function QuestionEditor({
  question: q,
  index,
  total,
  issues,
  confirming,
  t,
  typeNames,
  onChange,
  onMove,
  onDuplicate,
  onAskRemove,
  onKeep,
  onRemove,
}: {
  question: FormQuestion
  index: number
  total: number
  issues: string[]
  confirming: boolean
  t: BuilderStrings
  typeNames: Record<QuestionType, string>
  onChange: (next: FormQuestion) => void
  onMove: (step: -1 | 1) => void
  onDuplicate: () => void
  onAskRemove: () => void
  onKeep: () => void
  onRemove: () => void
}) {
  const id = React.useId()
  const n = index + 1
  const patch = (changes: Partial<FormQuestion>) => onChange({ ...q, ...changes })
  const several = q.type === "multiple"
  const icon = (label: string, child: React.ReactNode, onClick: () => void, focus: string, disabled = false) => (
    <Button type="button" variant="ghost" className="size-10" aria-label={label} data-focus={focus} disabled={disabled} onClick={onClick}>
      {child}
    </Button>
  )

  return (
    <li
      data-slot="builder-question"
      data-question={q.id}
      onKeyDown={(event) => {
        if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return
        event.preventDefault()
        onMove(event.key === "ArrowUp" ? -1 : 1)
      }}
      className="m-0 rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div tabIndex={-1} data-focus="heading" className="rounded-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {fill(t.question, { n })}
        </div>
        <div className="flex gap-1">
          {icon(fill(t.up, { n }), <ArrowUp aria-hidden />, () => onMove(-1), "up", !index)}
          {icon(fill(t.down, { n }), <ArrowDown aria-hidden />, () => onMove(1), "down", index === total - 1)}
          {icon(fill(t.copy, { n }), <Copy aria-hidden />, onDuplicate, "copy")}
          {icon(fill(t.remove, { n }), <Trash2 aria-hidden />, onAskRemove, "remove")}
        </div>
      </div>

      {confirming && (
        <div role="group" aria-label={t.confirmRemove} className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-destructive/40 p-2">
          <span className="me-auto text-sm font-medium">{t.confirmRemove}</span>
          <Button type="button" variant="outline" className="h-10" data-focus="keep" onClick={onKeep}>
            {t.keep}
          </Button>
          <Button type="button" variant="destructive" className="h-10" onClick={onRemove}>
            {t.delete}
          </Button>
        </div>
      )}

      {!!issues.length && (
        <ul id={`${id}-issues`} className="m-0 mt-2 list-none p-0 text-sm text-destructive">
          {issues.map((issue) => (
            <li key={issue} className="m-0">{issue}</li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap gap-3">
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm font-medium">
          {t.type}
          <select
            name="type"
            value={q.type}
            onChange={(event) => onChange(changeType(q, event.target.value as QuestionType))}
            className="h-10 rounded-md border border-input bg-background px-2 text-sm font-normal"
          >
            {QUESTION_TYPES.map((type) => (
              <option key={type} value={type}>{typeNames[type]}</option>
            ))}
          </select>
        </label>
        <label className="flex w-24 flex-col gap-1 text-sm font-medium">
          {t.points}
          <Input name="points" inputMode="numeric" maxLength={6} value={q.points} onChange={(e) => patch({ points: e.target.value })} className="h-10" />
        </label>
      </div>

      <label className="mt-3 flex flex-col gap-1 text-sm font-medium">
        {t.prompt}
        <Textarea name="prompt" dir="auto" maxLength={2000} aria-describedby={issues.length ? `${id}-issues` : undefined} value={q.prompt} onChange={(e) => patch({ prompt: e.target.value })} />
      </label>

      {(q.type === "single" || several) && (
        <fieldset className="m-0 mt-3 min-w-0 border-0 p-0">
          <legend className="p-0 text-sm font-medium">{t.choices}</legend>
          <div className="mb-2 text-sm text-muted-foreground">{several ? t.markMany : t.markOne}</div>
          <div className="flex flex-col gap-2">
            {q.choices.map((choice, i) => (
              <div key={choice.id} className="flex items-center gap-2">
                <label className="flex size-10 shrink-0 items-center justify-center">
                  <input
                    type={several ? "checkbox" : "radio"}
                    name={`${id}-correct`}
                    aria-label={fill(t.correct, { n: i + 1 })}
                    checked={q.correctChoiceIds.includes(choice.id)}
                    onChange={(event) =>
                      patch({
                        correctChoiceIds: !several
                          ? [choice.id]
                          : event.target.checked
                            ? [...q.correctChoiceIds, choice.id]
                            : q.correctChoiceIds.filter((c) => c !== choice.id),
                      })
                    }
                    className="size-4 accent-primary"
                  />
                </label>
                <Input
                  aria-label={fill(t.choice, { n: i + 1 })}
                  placeholder={fill(t.choice, { n: i + 1 })}
                  dir="auto"
                  maxLength={500}
                  data-choice={choice.id}
                  value={choice.text}
                  onChange={(e) => patch({ choices: q.choices.map((c) => (c.id === choice.id ? { ...c, text: e.target.value } : c)) })}
                  className="h-10"
                />
                {icon(
                  fill(t.removeChoice, { n: i + 1 }),
                  <X aria-hidden />,
                  () => patch({ choices: q.choices.filter((c) => c.id !== choice.id), correctChoiceIds: q.correctChoiceIds.filter((c) => c !== choice.id) }),
                  "remove-choice",
                  q.choices.length <= 2
                )}
              </div>
            ))}
          </div>
          <Button type="button" variant="outline" className="mt-2 h-10" disabled={q.choices.length >= MAX_CHOICES} onClick={() => patch({ choices: [...q.choices, { id: newKey(), text: "" }] })}>
            <Plus aria-hidden />
            {t.addChoice}
          </Button>
        </fieldset>
      )}

      {q.type === "truefalse" && (
        <fieldset className="m-0 mt-3 flex gap-4 border-0 p-0">
          <legend className="p-0 text-sm font-medium">{t.answer}</legend>
          {[true, false].map((value) => (
            <label key={String(value)} className="flex h-10 items-center gap-2 text-sm">
              <input type="radio" name={`${id}-truth`} checked={q.correct === value} onChange={() => patch({ correct: value })} className="size-4 accent-primary" />
              {value ? t.yes : t.no}
            </label>
          ))}
        </fieldset>
      )}

      {q.type === "text" && (
        <div className="mt-3 flex flex-col gap-2">
          {q.acceptedAnswers.map((answer, i) => (
            // Accepted answers are plain strings, so their place is their identity.
            <div key={i} className="flex items-center gap-2">
              <Input
                aria-label={fill(t.accepted, { n: i + 1 })}
                placeholder={fill(t.accepted, { n: i + 1 })}
                dir="auto"
                maxLength={500}
                value={answer}
                onChange={(e) => patch({ acceptedAnswers: q.acceptedAnswers.map((a, j) => (j === i ? e.target.value : a)) })}
                className="h-10"
              />
              {icon(fill(t.removeAccepted, { n: i + 1 }), <X aria-hidden />, () => patch({ acceptedAnswers: q.acceptedAnswers.filter((_, j) => j !== i) }), "remove-accepted", q.acceptedAnswers.length <= 1)}
            </div>
          ))}
          <Button type="button" variant="outline" className="h-10 self-start" disabled={q.acceptedAnswers.length >= MAX_CHOICES} onClick={() => patch({ acceptedAnswers: [...q.acceptedAnswers, ""] })}>
            <Plus aria-hidden />
            {t.addAccepted}
          </Button>
        </div>
      )}

      {q.type === "number" && (
        <label className="mt-3 flex max-w-48 flex-col gap-1 text-sm font-medium">
          {t.number}
          <Input name="correctNumber" dir="ltr" inputMode="decimal" maxLength={30} value={q.correctNumber} onChange={(e) => patch({ correctNumber: e.target.value })} className="h-10" />
        </label>
      )}

      <label className="mt-3 flex flex-col gap-1 text-sm font-medium">
        {t.explanation}
        <Textarea name="explanation" dir="auto" maxLength={2000} value={q.explanation} onChange={(e) => patch({ explanation: e.target.value })} />
      </label>
    </li>
  )
}
