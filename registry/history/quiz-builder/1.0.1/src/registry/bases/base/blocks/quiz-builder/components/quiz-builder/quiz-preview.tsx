import * as React from "react"

import { fill, type BuilderStrings } from "./dictionary"
import type { QuizForm } from "./model"

/** How the quiz reads to the person taking it. No right answers are drawn. */
export function QuizPreview({ form, t }: { form: QuizForm; t: BuilderStrings }) {
  return (
    <div data-slot="builder-preview" className="flex flex-col gap-3">
      <div>
        <div dir="auto" className="text-xl font-semibold break-words">{form.title || t.newQuiz}</div>
        {form.instructions && (
          <div dir="auto" className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{form.instructions}</div>
        )}
        {form.minutes.trim() && <div className="mt-1 text-sm">{fill(t.timeLimit, { n: form.minutes })}</div>}
      </div>
      {!form.questions.length && <div className="text-sm text-muted-foreground">{t.empty}</div>}
      {form.questions.map((q, i) => (
        <fieldset key={q.id} disabled className="m-0 min-w-0 rounded-xl border bg-card p-4">
          <div className="text-sm text-muted-foreground">
            {fill(t.question, { n: i + 1 })} · {t.points}: {q.points}
          </div>
          <div dir="auto" className="mt-1 font-semibold break-words whitespace-pre-wrap">{q.prompt}</div>
          {q.type === "text" || q.type === "number" ? (
            <div className="mt-3 rounded-md border border-dashed p-2 text-sm text-muted-foreground">{t.yourAnswer}</div>
          ) : (
            <div className="mt-3 flex flex-col gap-2">
              {(q.type === "truefalse" ? [{ id: "yes", text: t.yes }, { id: "no", text: t.no }] : q.choices).map((choice) => (
                <label key={choice.id} className="flex items-center gap-2 text-sm">
                  <input type={q.type === "multiple" ? "checkbox" : "radio"} name={q.id} />
                  <span dir="auto" className="min-w-0 break-words">{choice.text}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
      ))}
    </div>
  )
}
