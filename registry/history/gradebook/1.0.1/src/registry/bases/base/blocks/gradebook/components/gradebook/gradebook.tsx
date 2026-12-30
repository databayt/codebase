"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { assessmentAverage, personAverage, type Assessment, type Mark, type MarkEntry, type Person } from "./average"
import { fill, GRADEBOOK_DICTIONARY, PROBLEMS, type GradebookLang, type GradebookStrings } from "./dictionary"
import { MarkInput } from "./mark-input"
import { hundredthsText, keyOf, parseMark, planPaste, type MarkProblem, type PastePlan } from "./marks"
import { useMarks, type MarkRequest, type MarkResult } from "./use-marks"

export type GradebookProps = {
  people: Person[]
  assessments: Assessment[]
  marks: MarkEntry[]
  onSave: (request: MarkRequest) => Promise<MarkResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: GradebookLang
  strings?: Partial<GradebookStrings>
  className?: string
}

type Draft = { text: string; problem?: MarkProblem }

export function Gradebook({ people, assessments, marks, onSave, lang, strings, className }: GradebookProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...GRADEBOOK_DICTIONARY[locale], ...strings }
  const rtl = locale === "ar"
  const store = useMarks(marks, onSave)
  const id = React.useId()

  // Text in a cell that is being typed, or that could not be read.
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [paste, setPaste] = React.useState<{ plan: PastePlan | "tooBig"; from: HTMLInputElement } | null>(null)
  const [picked, setPicked] = React.useState("")
  const one = assessments.find((a) => a.id === picked) ?? assessments[0]

  const panel = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (paste) panel.current?.focus()
  }, [paste])

  const setDraft = (key: string, draft?: Draft) =>
    setDrafts((now) => {
      const next = { ...now }
      if (draft) next[key] = draft
      else delete next[key]
      return next
    })

  const label = (mark: Mark | null) =>
    !mark ? "" : mark.kind === "score" ? hundredthsText(mark.score) : mark.kind === "absent" ? t.absent : t.excused

  function commit(person: Person, assessment: Assessment) {
    const key = keyOf(person.id, assessment.id)
    const draft = drafts[key]
    if (!draft) return
    const { mark, problem } = parseMark(draft.text, assessment.max)
    if (problem) return setDraft(key, { text: draft.text, problem })
    setDraft(key)
    store.write([{ personId: person.id, assessmentId: assessment.id, mark }])
  }

  function move(from: HTMLInputElement, row: number, column: number) {
    const to = from
      .closest("[data-grid]")
      ?.querySelector<HTMLInputElement>(`input[data-row="${row}"][data-column="${column}"]`)
    if (to && to !== from) {
      to.focus()
      to.scrollIntoView({ block: "nearest", inline: "nearest" })
    }
    return !!to && to !== from
  }

  function field(person: Person, assessment: Assessment, row: number, column: number, phone = false) {
    const key = keyOf(person.id, assessment.id)
    const draft = drafts[key]
    return (
      <MarkInput
        state={store.state(key)}
        // The grid takes letters for absent and excused; the list has buttons.
        inputMode={phone ? "decimal" : undefined}
        aria-label={`${person.name}${rtl ? "،" : ","} ${assessment.title}`}
        aria-invalid={draft?.problem || store.state(key) === "failed" ? true : undefined}
        aria-describedby={draft?.problem || store.state(key) === "failed" ? `${id}-problems` : undefined}
        data-row={row}
        data-column={column}
        value={draft ? draft.text : label(store.mark(key))}
        onFocus={(event) => event.target.select()}
        onClick={(event) => !drafts[key] && event.currentTarget.select()}
        onChange={(event) => setDraft(key, { text: event.target.value })}
        onBlur={() => commit(person, assessment)}
        onPaste={(event) => {
          const plan = planPaste(event.clipboardData.getData("text/plain"), row, column, people, assessments, store.mark)
          if (!plan) return
          event.preventDefault()
          setPaste({ plan, from: event.currentTarget })
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey) return
          const input = event.currentTarget
          const typing = !!draft && !draft.problem
          let step: [number, number] | null = null
          if (event.key === "Escape") {
            if (!draft) return
            event.preventDefault()
            setDraft(key)
            requestAnimationFrame(() => input.select())
            return
          }
          if (event.key === "Enter") step = [event.shiftKey ? -1 : 1, 0]
          else if (event.shiftKey) return
          else if (event.key === "ArrowUp") step = [-1, 0]
          else if (event.key === "ArrowDown") step = [1, 0]
          // While typing, left and right belong to the caret.
          else if (!typing && event.key === "ArrowLeft") step = [0, rtl ? 1 : -1]
          else if (!typing && event.key === "ArrowRight") step = [0, rtl ? -1 : 1]
          if (!step) return
          event.preventDefault()
          // Leaving the cell commits it; at an edge, commit where we are.
          if (!move(input, row + step[0], column + step[1])) {
            commit(person, assessment)
            requestAnimationFrame(() => input.select())
          }
        }}
      />
    )
  }

  const rows = people.map((person) =>
    personAverage(assessments, assessments.map((a) => store.mark(keyOf(person.id, a.id)) ?? undefined))
  )
  const columns = assessments.map((a) =>
    assessmentAverage(a, people.map((p) => store.mark(keyOf(p.id, a.id)) ?? undefined))
  )
  const percent = (value: number | null) =>
    value === null ? "—" : <bdi dir="ltr">{hundredthsText(value)}%</bdi>
  const plain = (value: number | null) => (value === null ? "—" : hundredthsText(value))
  const about = (a: Assessment) => `${fill(t.outOf, { max: hundredthsText(a.max) })} · ${fill(t.weight, { weight: a.weight })}`

  const problems = people.flatMap((person) =>
    assessments.flatMap((assessment) => {
      const key = keyOf(person.id, assessment.id)
      const draft = drafts[key]
      const who = `${person.name} · ${assessment.title}`
      if (draft?.problem) return [{ key, text: `${who}: ${PROBLEMS[locale][draft.problem]}`, refused: false }]
      if (store.state(key) === "failed") return [{ key, text: `${who}: ${store.error(key) ?? t.refused}`, refused: true }]
      return []
    })
  )
  const saving = store.all.some(([, cell]) => cell.state === "saving")
  const saved = store.all.some(([, cell]) => cell.state === "saved")

  function close(apply: boolean) {
    if (!paste) return
    if (apply && paste.plan !== "tooBig") {
      // By id: a row that has gone meanwhile is skipped, never its neighbour.
      const changes = paste.plan.changes.filter(
        (c) => people.some((p) => p.id === c.person.id) && assessments.some((a) => a.id === c.assessment.id)
      )
      setDrafts((now) => {
        const next = { ...now }
        for (const c of changes) delete next[keyOf(c.person.id, c.assessment.id)]
        return next
      })
      store.write(changes.map((c) => ({ personId: c.person.id, assessmentId: c.assessment.id, mark: c.mark })))
    }
    const { from } = paste
    setPaste(null)
    requestAnimationFrame(() => from.focus())
  }

  const root = cn("flex w-full min-w-0 flex-col gap-3 p-4 text-start text-foreground", className)
  if (!people.length || !assessments.length) {
    return (
      <div dir={rtl ? "rtl" : "ltr"} data-slot="gradebook" className={root}>
        <div className="rounded-xl border p-6 text-sm text-muted-foreground">{t.empty}</div>
      </div>
    )
  }

  const sticky = "sticky start-0 z-10 border-e bg-card px-3 py-2 text-start font-medium"

  return (
    <div dir={rtl ? "rtl" : "ltr"} data-slot="gradebook" className={root}>
      <div className="hidden text-sm text-muted-foreground md:block">{t.hint}</div>

      {paste && (
        <div
          ref={panel}
          tabIndex={-1}
          role="group"
          aria-label={t.checkPaste}
          data-slot="gradebook-paste"
          onKeyDown={(event) => event.key === "Escape" && close(false)}
          className="rounded-xl border bg-card p-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="font-semibold">{t.checkPaste}</div>
          {paste.plan === "tooBig" ? (
            <div className="mt-2">{t.tooBig}</div>
          ) : (
            <>
              <div className="mt-2 flex flex-wrap gap-x-4">
                <span>{fill(t.changes, { n: paste.plan.changes.length })}</span>
                <span>{fill(t.bad, { n: paste.plan.refused.length })}</span>
                <span>{fill(t.outside, { n: paste.plan.outside })}</span>
              </div>
              <ul className="m-0 mt-2 max-h-40 list-none overflow-auto p-0">
                {paste.plan.refused.slice(0, 10).map((r) => (
                  <li key={keyOf(r.person.id, r.assessment.id)} className="m-0 text-destructive">
                    {r.person.name} · {r.assessment.title}: <bdi>{r.text}</bdi>. {PROBLEMS[locale][r.problem]}
                  </li>
                ))}
                {paste.plan.changes.slice(0, 10).map((c) => (
                  <li key={keyOf(c.person.id, c.assessment.id)} className="m-0">
                    {c.person.name} · {c.assessment.title}: {label(store.mark(keyOf(c.person.id, c.assessment.id))) || "—"}
                    {" "}<span aria-hidden className="inline-block rtl:rotate-180">→</span>{" "}
                    {label(c.mark)}
                  </li>
                ))}
                {paste.plan.changes.length > 10 && (
                  <li className="m-0 text-muted-foreground">{fill(t.more, { n: paste.plan.changes.length - 10 })}</li>
                )}
              </ul>
            </>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-10" onClick={() => close(false)}>
              {t.cancel}
            </Button>
            {paste.plan !== "tooBig" && !!paste.plan.changes.length && (
              <Button type="button" className="h-10" onClick={() => close(true)}>
                {t.apply}
              </Button>
            )}
          </div>
        </div>
      )}

      <div data-grid className="hidden max-h-[70vh] scroll-ps-44 scroll-pt-16 overflow-auto rounded-xl border bg-card md:block">
        <table className="m-0 w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{t.caption}</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(sticky, "top-0 z-30 min-w-44 border-b")}>{t.person}</th>
              {assessments.map((a) => (
                <th key={a.id} scope="col" className="sticky top-0 z-20 min-w-32 border-b bg-card px-2 py-2 text-center font-medium">
                  <div dir="auto">{a.title}</div>
                  <div className="text-xs font-normal text-muted-foreground">{about(a)}</div>
                </th>
              ))}
              <th scope="col" className="sticky top-0 z-20 min-w-24 border-s border-b bg-card px-2 py-2 text-center font-medium">{t.average}</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person, row) => (
              <tr key={person.id}>
                <th scope="row" className={cn(sticky, "border-b")}>
                  <bdi>{person.name}</bdi>
                </th>
                {assessments.map((a, column) => (
                  <td key={a.id} className="border-b p-1">{field(person, a, row, column)}</td>
                ))}
                <td data-average={person.id} className="border-s border-b px-2 text-center font-medium tabular-nums">{percent(rows[row])}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={sticky}>{t.groupAverage}</th>
              {assessments.map((a, i) => (
                <td key={a.id} data-average={a.id} className="px-2 py-2 text-center font-medium tabular-nums">{plain(columns[i])}</td>
              ))}
              <td className="border-s" />
            </tr>
          </tfoot>
        </table>
      </div>

      <div data-grid data-slot="gradebook-list" className="flex flex-col gap-3 md:hidden">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t.assessment}
          <select name="assessment" value={one.id} onChange={(event) => setPicked(event.target.value)} className="h-10 rounded-md border border-input bg-background px-2 text-sm font-normal">
            {assessments.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>
        </label>
        <div className="text-sm text-muted-foreground">
          {about(one)} · {t.groupAverage}: {plain(columns[assessments.indexOf(one)])}
        </div>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {people.map((person, row) => {
            const key = keyOf(person.id, one.id)
            const mark = store.mark(key)
            return (
              <li key={person.id} className="m-0 rounded-xl border bg-card p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium break-words"><bdi>{person.name}</bdi></div>
                    <div className="text-xs text-muted-foreground">{t.average}: {percent(rows[row])}</div>
                  </div>
                  <div className="w-28 shrink-0 rounded-md border border-input">{field(person, one, row, assessments.indexOf(one), true)}</div>
                </div>
                {/* A number pad has no letters. */}
                <div className="mt-2 flex gap-2">
                  {(["absent", "excused"] as const).map((kind) => (
                    <Button
                      key={kind}
                      type="button"
                      variant={mark?.kind === kind ? "secondary" : "outline"}
                      className="h-10 flex-1"
                      aria-pressed={mark?.kind === kind}
                      onClick={() => {
                        setDraft(key)
                        store.write([{ personId: person.id, assessmentId: one.id, mark: mark?.kind === kind ? null : { kind } }])
                      }}
                    >
                      {t[kind]}
                    </Button>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {!!problems.length && (
        <div id={`${id}-problems`} role="alert" data-slot="gradebook-problems" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <ul className="m-0 list-none p-0">
            {problems.map((problem) => (
              <li key={problem.key} className="m-0 flex flex-wrap items-center justify-between gap-2 text-destructive">
                <span>{problem.text}</span>
                {problem.refused && (
                  <Button type="button" variant="ghost" className="h-8" onClick={() => store.dismiss(problem.key)}>
                    {t.dismiss}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div role="status" data-slot="gradebook-status" className="text-sm text-muted-foreground">
        {saving ? t.saving : problems.length ? `${t.notSaved}: ${problems.length}` : saved ? t.saved : ""}
      </div>
      <div className="text-xs text-muted-foreground">{t.rule}</div>
    </div>
  )
}
