"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { BUILDER_DICTIONARY, fill, ISSUES, TYPE_NAMES, type BuilderLang, type BuilderStrings } from "./dictionary"
import {
  contentOf,
  duplicate,
  emptyQuestion,
  MAX_QUESTIONS,
  newKey,
  QUESTION_TYPES,
  toData,
  toForm,
  validate,
  type FormQuestion,
  type Issue,
  type QuestionType,
  type QuizDraft,
  type QuizForm,
} from "./model"
import { QuestionEditor } from "./question-editor"
import { QuizPreview } from "./quiz-preview"

export type BuilderSaveRequest = {
  quiz: QuizDraft
  intent: "draft" | "publish"
  /** The same on every retry of the same content. */
  idempotencyKey: string
}
export type BuilderSaveResult = { ok: true; id: string } | { ok: false; error?: string }

export type QuizBuilderProps = {
  quiz: QuizDraft
  onSave: (request: BuilderSaveRequest) => Promise<BuilderSaveResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: BuilderLang
  strings?: Partial<BuilderStrings>
  className?: string
}

export function QuizBuilder({ quiz, onSave, lang, strings, className }: QuizBuilderProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...BUILDER_DICTIONARY[locale], ...strings }

  // When the app's quiz changes it replaces what is on screen. `epoch` marks a
  // different quiz, so a late answer about the old one is dropped. `known` is
  // the content the app already has: a refresh that only brings that back, as
  // after a save, leaves what was typed since alone. `sent` is the last content
  // on its way: a new quiz may come back under its id before the answer does.
  const seen = JSON.stringify(quiz)
  const [state, setState] = React.useState(() => {
    const form = toForm(quiz)
    return { seen, id: quiz.id, epoch: 0, form, known: contentOf(form), sent: "" }
  })
  if (state.seen !== seen) {
    const theirs = toForm(quiz)
    const known = contentOf(theirs)
    const firstSave = !state.id && known === state.sent
    const other = !quiz.id || (state.id !== quiz.id && !firstSave)
    const echo = known === state.known || known === state.sent
    const { id, status } = theirs
    setState({
      seen,
      id: quiz.id,
      epoch: state.epoch + (other ? 1 : 0),
      form: !other && echo ? { ...state.form, id, status } : theirs,
      known,
      sent: other ? "" : state.sent,
    })
  }
  const { form, epoch, known } = state

  const [ui, setUi] = React.useState({
    epoch: 0,
    busy: "" as "" | "draft" | "publish",
    attempted: false,
    preview: false,
    removing: "",
    failure: "",
    notice: "",
  })
  if (ui.epoch !== epoch) {
    setUi({ epoch, busy: "", attempted: false, preview: false, removing: "", failure: "", notice: "" })
  }
  const patchUi = (patch: Partial<typeof ui>) => setUi((now) => ({ ...now, ...patch }))

  const published = form.status === "published"
  const dirty = contentOf(form) !== known
  const issues = ui.attempted ? validate(form) : []
  const message = (issue: Issue) => ISSUES[locale][issue.code]

  const [newType, setNewType] = React.useState<QuestionType>("single")
  const root = React.useRef<HTMLDivElement>(null)
  const focusNext = React.useRef<(() => HTMLElement | null | undefined) | null>(null)
  React.useEffect(() => {
    const target = focusNext.current?.()
    focusNext.current = null
    target?.focus()
  })
  const find = (selector: string) => () => root.current?.querySelector<HTMLElement>(selector)
  const inQuestion = (id: string, part: string) => find(`[data-question="${CSS.escape(id)}"] [data-focus="${part}"]`)

  const running = React.useRef(-1)
  const current = React.useRef(epoch)
  React.useEffect(() => {
    current.current = epoch
  }, [epoch])
  const attempt = React.useRef<{ print: string; key: string } | null>(null)

  const edit = (change: (now: QuizForm) => Partial<QuizForm>) => {
    setState((now) => ({ ...now, form: { ...now.form, ...change(now.form) } }))
    if (ui.failure || ui.notice) patchUi({ failure: "", notice: "" })
  }
  const questions = (change: (list: FormQuestion[]) => FormQuestion[]) =>
    edit((now) => ({ questions: change(now.questions) }))

  function insert(at: number, question: FormQuestion) {
    questions((list) => [...list.slice(0, at), question, ...list.slice(at)])
    focusNext.current = inQuestion(question.id, "heading")
    patchUi({ removing: "", notice: fill(t.added, { n: at + 1 }) })
  }

  function move(id: string, step: -1 | 1) {
    const from = form.questions.findIndex((q) => q.id === id)
    const to = from + step
    if (from < 0 || to < 0 || to >= form.questions.length) return
    // A moved node loses focus, so put it back; at an end, on the other arrow.
    const had = document.activeElement as HTMLElement | null
    questions((list) => {
      const next = [...list]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
    focusNext.current = () =>
      had?.isConnected && !(had as HTMLButtonElement).disabled ? had : inQuestion(id, step < 0 ? "down" : "up")()
    patchUi({ notice: fill(t.moved, { n: to + 1, total: form.questions.length }) })
  }

  function remove(id: string) {
    const at = form.questions.findIndex((q) => q.id === id)
    if (at < 0) return
    const neighbour = form.questions[at + 1] ?? form.questions[at - 1]
    questions((list) => list.filter((q) => q.id !== id))
    focusNext.current = neighbour ? inQuestion(neighbour.id, "heading") : find("[data-focus=add]")
    patchUi({ removing: "", notice: t.removed })
  }

  function goTo(issue: Issue) {
    if (issue.index >= 0) focusNext.current = inQuestion(form.questions[issue.index].id, "heading")
    else focusNext.current = find(issue.code === "noQuestions" ? "[data-focus=add]" : `input[name=${issue.code}]`)
    patchUi({ preview: false })
  }

  async function send(intent: "draft" | "publish") {
    if (running.current === epoch) return
    if (intent === "publish") {
      const found = validate(form)
      if (found.length) {
        goTo(found[0])
        return patchUi({ attempted: true, preview: false, failure: "", notice: "" })
      }
    }
    const data = toData(form, intent === "publish")
    const print = JSON.stringify([intent, data])
    if (attempt.current?.print !== print) attempt.current = { print, key: newKey() }

    running.current = epoch
    const sent = contentOf(toForm(data))
    setState((now) => ({ ...now, sent }))
    patchUi({ busy: intent, failure: "", notice: "" })
    let result: BuilderSaveResult
    try {
      result = await onSave({ quiz: data, intent, idempotencyKey: attempt.current.key })
    } catch {
      result = { ok: false }
    }
    if (current.current !== epoch) return
    running.current = -1
    if (!result.ok) {
      focusNext.current = find("[data-focus=failure]")
      return patchUi({ busy: "", failure: result.error ?? t.failed })
    }
    attempt.current = null
    const { id } = result
    // The form may have moved on while this was on the way: only what was sent
    // counts as saved.
    setState((now) => ({
      ...now,
      id,
      known: sent,
      form: { ...now.form, id, status: data.status },
    }))
    patchUi({ busy: "", attempted: false, notice: intent === "publish" ? t.done : t.saved })
  }

  // "Saved" stops being true as soon as something newer is on screen.
  const stale = dirty && (!ui.notice || ui.notice === t.saved || ui.notice === t.done)
  const field = "flex flex-col gap-1 text-sm font-medium"

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="quiz-builder"
      className={cn("flex w-full flex-col gap-4 p-4 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-lg font-semibold">
          {t.quiz}
          <span data-slot="builder-status" className="ms-2 rounded-full border px-2 py-0.5 text-xs font-medium">
            {published ? t.published : t.draft}
          </span>
        </div>
        <Button type="button" variant="outline" className="h-10" aria-pressed={ui.preview} onClick={() => patchUi({ preview: !ui.preview })}>
          {ui.preview ? t.edit : t.preview}
        </Button>
      </div>

      {ui.preview ? (
        <QuizPreview form={form} t={t} />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
            <label className={field}>
              {t.title}
              <Input name="title" dir="auto" maxLength={200} aria-invalid={issues.some((i) => i.code === "title") || undefined} value={form.title} onChange={(e) => edit(() => ({ title: e.target.value }))} className="h-10" />
            </label>
            <label className={field}>
              {t.instructions}
              <Textarea name="instructions" dir="auto" maxLength={2000} value={form.instructions} onChange={(e) => edit(() => ({ instructions: e.target.value }))} />
            </label>
            <label className={cn(field, "max-w-64")}>
              {t.minutes}
              <Input name="minutes" inputMode="numeric" maxLength={6} placeholder={t.noLimit} aria-invalid={issues.some((i) => i.code === "minutes") || undefined} value={form.minutes} onChange={(e) => edit(() => ({ minutes: e.target.value }))} className="h-10" />
            </label>
          </div>

          {!form.questions.length ? (
            <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t.empty}</div>
          ) : (
            <>
              <div className="text-sm text-muted-foreground">{t.reorderHint}</div>
              <ol className="m-0 flex list-none flex-col gap-4 p-0">
                {form.questions.map((question, index) => (
                  <QuestionEditor
                    key={question.id}
                    question={question}
                    index={index}
                    total={form.questions.length}
                    issues={issues.filter((i) => i.index === index).map(message)}
                    confirming={ui.removing === question.id}
                    t={t}
                    typeNames={TYPE_NAMES[locale]}
                    onChange={(next) => questions((list) => list.map((q) => (q.id === next.id ? next : q)))}
                    onMove={(step) => move(question.id, step)}
                    onDuplicate={() => form.questions.length < MAX_QUESTIONS && insert(index + 1, duplicate(question))}
                    onAskRemove={() => {
                      focusNext.current = inQuestion(question.id, "keep")
                      patchUi({ removing: question.id })
                    }}
                    onKeep={() => {
                      focusNext.current = inQuestion(question.id, "remove")
                      patchUi({ removing: "" })
                    }}
                    onRemove={() => remove(question.id)}
                  />
                ))}
              </ol>
            </>
          )}

          <div className="flex flex-wrap items-end gap-2">
            <label className={cn(field, "min-w-40")}>
              {t.type}
              <select name="newType" value={newType} onChange={(e) => setNewType(e.target.value as QuestionType)} className="h-10 rounded-md border border-input bg-background px-2 text-sm font-normal">
                {QUESTION_TYPES.map((type) => (
                  <option key={type} value={type}>{TYPE_NAMES[locale][type]}</option>
                ))}
              </select>
            </label>
            <Button type="button" variant="outline" className="h-10" data-focus="add" disabled={form.questions.length >= MAX_QUESTIONS} onClick={() => insert(form.questions.length, emptyQuestion(newType))}>
              <Plus aria-hidden />
              {t.add}
            </Button>
          </div>
        </>
      )}

      {!!issues.length && (
        <div role="alert" data-slot="builder-issues" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <div className="font-medium text-destructive">{t.fix}</div>
          <ul className="m-0 mt-1 list-none p-0">
            {issues.map((issue) => (
              <li key={`${issue.index}-${issue.code}`} className="m-0">
                <button type="button" onClick={() => goTo(issue)} className="min-h-8 rounded-sm text-start underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {issue.index >= 0 && `${fill(t.question, { n: issue.index + 1 })}: `}
                  {message(issue)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {ui.failure && (
        <div role="alert" tabIndex={-1} data-focus="failure" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {ui.failure}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <div role="status" className="me-auto text-sm text-muted-foreground">
          {ui.busy ? (ui.busy === "publish" ? t.publishing : t.saving) : stale ? t.unsaved : ui.notice}
        </div>
        {!published && (
          <Button type="button" variant="outline" className="h-10" disabled={!!ui.busy} onClick={() => send("draft")}>
            {t.save}
          </Button>
        )}
        <Button type="button" className="h-10" disabled={!!ui.busy} onClick={() => send("publish")}>
          {published ? t.publishAgain : t.publish}
        </Button>
      </div>
    </div>
  )
}
