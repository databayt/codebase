"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import type { BoardStrings } from "./dictionary"
import { currentAnswers, looksLikeEmail } from "./logic"
import type { Opening, Question } from "./types"
import { EMPTY_DRAFT, type ApplyProblem, type Draft, type Fields } from "./use-apply"

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all))

export const selectClass = "h-11 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const CV_TYPES = ["pdf", "doc", "docx"]

type Props = {
  opening: Opening
  t: BoardStrings
  fields: Fields
  draft?: Draft
  busy: boolean
  problem?: ApplyProblem
  maxBytes: number
  onFields: (fields: Fields) => void
  onDraft: (change: Partial<Draft>) => void
  onFile: (file: File) => void
  onRemoveFile: () => void
  onSend: () => void
}

export function ApplyForm({ opening, t, fields, draft = EMPTY_DRAFT, busy, problem, maxBytes, onFields, onDraft, onFile, onRemoveFile, onSend }: Props) {
  const id = React.useId()
  const form = React.useRef<HTMLFormElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const [tried, setTried] = React.useState(false)
  const [badFile, setBadFile] = React.useState(false)
  const questions = opening.questions ?? []
  const { file } = draft
  const answers = currentAnswers(questions, draft.answers)

  const errors: Record<string, string> = {}
  if (!fields.name.trim()) errors.name = t.required
  if (!looksLikeEmail(fields.email.trim())) errors.email = fields.email.trim() ? t.badEmail : t.required
  if (file?.state === "sending") errors.cv = t.waitUpload
  else if (file?.state === "failed") errors.cv = t.uploadFailed
  else if (opening.cvRequired && !file) errors.cv = t.required
  for (const q of questions) if (q.required && !answers[q.id]) errors[`q-${q.id}`] = t.required
  if (!draft.consent) errors.consent = t.required

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    setTried(true)
    const wrong = Object.keys(errors)[0]
    if (wrong) return form.current?.querySelector<HTMLElement>(`[data-field="${CSS.escape(wrong)}"]`)?.focus()
    onSend()
  }

  function choose(chosen: File | undefined) {
    if (!chosen || busy) return
    const ok = chosen.size > 0 && chosen.size <= maxBytes && CV_TYPES.includes(chosen.name.slice(chosen.name.lastIndexOf(".") + 1).toLowerCase())
    setBadFile(!ok)
    if (ok) onFile(chosen)
  }

  const error = (name: string) =>
    tried && errors[name] ? (
      <div role="alert" data-error={name} className="text-sm text-destructive">
        {errors[name]}
      </div>
    ) : null

  const text = (name: "name" | "email" | "phone", type: string, autoComplete: string) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
        {t[name]}
        {name === "phone" ? <span className="text-muted-foreground"> ({t.optional})</span> : null}
      </label>
      <Input id={`${id}-${name}`} data-field={name} type={type} dir={name === "name" ? "auto" : "ltr"} autoComplete={autoComplete} className="h-11 text-start" maxLength={200} value={fields[name]} readOnly={busy} aria-invalid={tried && !!errors[name]} onChange={(e) => onFields({ ...fields, [name]: e.target.value })} />
      {error(name)}
    </div>
  )

  function answer(q: Question) {
    const value = draft.answers[q.id] ?? ""
    const set = (next: string) => !busy && onDraft({ answers: { ...draft.answers, [q.id]: next } })
    const shared = { id: `${id}-q-${q.id}`, "data-field": `q-${q.id}`, "aria-invalid": tried && !!errors[`q-${q.id}`] }
    if (q.type === "long") return <Textarea {...shared} rows={3} maxLength={2000} dir="auto" value={value} readOnly={busy} onChange={(e) => set(e.target.value)} />
    if (q.type === "text") return <Input {...shared} className="h-11" maxLength={300} dir="auto" value={value} readOnly={busy} onChange={(e) => set(e.target.value)} />
    const options = q.type === "yesno" ? [["yes", t.yes], ["no", t.no]] : q.options.map((o) => [o, o])
    return (
      <select {...shared} className={selectClass} value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{t.pick}</option>
        {options.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    )
  }

  return (
    <form ref={form} noValidate onSubmit={submit} data-slot="board-apply" className="flex flex-col gap-3 border-t pt-3">
      <div role="heading" aria-level={3} className="font-semibold">{t.apply}</div>
      {text("name", "text", "name")}
      {text("email", "email", "email")}
      {text("phone", "tel", "tel")}

      <div className="flex flex-col items-start gap-1">
        <div className="text-sm font-medium">
          {t.cv}
          {opening.cvRequired ? null : <span className="text-muted-foreground"> ({t.optional})</span>}
        </div>
        <input ref={input} type="file" className="hidden" accept={CV_TYPES.map((x) => `.${x}`).join(",")} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = "" }} />
        {file ? (
          <div data-slot="board-file" className="flex w-full flex-col gap-1 rounded-lg border p-2 text-sm">
            <bdi className="font-medium break-all">{file.file.name}</bdi>
            {file.state === "sending" ? <progress className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" max={1} value={file.progress} aria-label={t.uploading} /> : null}
            <div role="status">{file.state === "done" ? t.uploaded : file.state === "sending" ? t.uploading : `${t.uploadFailed} ${file.error ?? ""}`}</div>
            <div className="flex flex-wrap gap-2">
              {file.state === "failed" ? (
                <Button type="button" variant="outline" className="h-11" data-act="retry-file" onClick={() => onFile(file.file)}>{t.retry}</Button>
              ) : null}
              <Button type="button" variant="ghost" className="h-11" data-act="remove-file" aria-disabled={busy} onClick={() => !busy && onRemoveFile()}>{t.removeFile}</Button>
            </div>
          </div>
        ) : null}
        <Button type="button" variant="outline" className="h-11" data-field="cv" data-act="choose-file" aria-disabled={busy} onClick={() => !busy && input.current?.click()}>{t.chooseFile}</Button>
        {badFile ? <div role="alert" className="text-sm text-destructive">{fill(t.badFile, { mb: Math.round(maxBytes / 100_000) / 10 })}</div> : null}
        {error("cv")}
      </div>

      {questions.map((q) => (
        <div key={q.id} className="flex flex-col gap-1">
          <label htmlFor={`${id}-q-${q.id}`} className="text-sm font-medium break-words">
            <bdi>{q.label}</bdi>
            {q.required ? null : <span className="text-muted-foreground"> ({t.optional})</span>}
          </label>
          {answer(q)}
          {error(`q-${q.id}`)}
        </div>
      ))}

      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-note`} className="text-sm font-medium">
          {t.note} <span className="text-muted-foreground">({t.optional})</span>
        </label>
        <Textarea id={`${id}-note`} data-field="note" rows={3} maxLength={2000} dir="auto" value={draft.note} readOnly={busy} onChange={(e) => onDraft({ note: e.target.value })} />
      </div>

      <label className="flex min-h-11 items-start gap-2 text-sm">
        <input type="checkbox" data-field="consent" className="mt-0.5 size-5 shrink-0 accent-primary" checked={draft.consent} onChange={(e) => !busy && onDraft({ consent: e.target.checked })} />
        <span>{t.consent}</span>
      </label>
      {error("consent")}

      {problem ? (
        <div role="alert" data-slot="board-problem" className="text-sm font-medium text-destructive">
          {problem.type === "lost" ? t.lost : `${t.refused} ${problem.error ?? ""}`}
        </div>
      ) : null}
      <Button type="submit" className="h-11 self-start" data-act="apply" aria-disabled={busy}>
        {busy ? t.sending : t.send}
      </Button>
    </form>
  )
}
