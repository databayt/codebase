"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { formatInstant, formatNumber, isPast, parseScore } from "./logic"
import { createMarking, type MarkingOptions } from "./marking"
import { FileName, type Shared } from "./parts"

export function Teacher({ lang, t, ...props }: MarkingOptions & Shared) {
  const { task, people, timeZone } = props
  const [marking] = React.useState(() => createMarking(props))
  const state = React.useSyncExternalStore(marking.subscribe, marking.snapshot, marking.initial)
  React.useLayoutEffect(() => {
    marking.use({ ...props })
  })
  React.useEffect(() => marking.enter(), [marking])
  React.useEffect(() => {
    if (!state.unstored) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [state.unstored])

  const [openId, setOpenId] = React.useState<string | null>(null)
  const [picked, setPicked] = React.useState<string[]>([])
  const [focus, setFocus] = React.useState<{ on: string } | null>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  React.useEffect(() => {
    if (focus) box.current?.querySelector<HTMLElement>(`[data-focus="${CSS.escape(focus.on)}"]`)?.focus()
  }, [focus])

  const number = (value: number) => formatNumber(value, lang)
  const statusOf = (person: string) => {
    const work = marking.workOf(person)
    const returned = marking.returnedOf(person)
    if (!work) return isPast(props.now, task.dueAt) ? "missing" : "waiting"
    if (returned && !(Date.parse(work.submittedAt!) > Date.parse(returned.returnedAt))) return "returned"
    return work.late ? "lateWork" : "turnedIn"
  }
  const statuses = people.map((p) => statusOf(p.id))
  const open = people.find((p) => p.id === openId)
  const chosen = picked.filter((p) => marking.workOf(p))
  const sending = Object.values(state.results).some((r) => r?.state === "sending")

  async function give(ids: string[]) {
    const stopped = await marking.send(ids)
    setPicked((now) => now.filter((p) => !ids.includes(p) || stopped.includes(p)))
  }

  const outcome = (person: string) => {
    const result = state.results[person]
    if (!result) return null
    const text =
      result.state === "sending" ? t.returning
      : result.state === "done" ? t.returnedNow
      : result.why ? t[result.why]
      : (result.error ?? t.returnFailed)
    return (
      <div role="status" data-result={result.state} className={cn("basis-full text-xs", result.state === "failed" && "text-destructive")}>
        {text}
      </div>
    )
  }

  function panel(person: { id: string; name: string }) {
    const work = marking.workOf(person.id)
    const draft = marking.draftOf(person.id)
    const newer = !!work && !!state.drafts[person.id] && draft.version !== work.version
    const total = marking.markOf(draft)
    const field = (label: string, value: string, max: number, write: (text: string) => void) => {
      const wrong = value.trim() !== "" && parseScore(value, max) === null
      return (
        <label key={label} className="grid gap-1 text-sm">
          <span>{`${label} (${t.outOf.replace("{max}", number(max))})`}</span>
          <Input inputMode="decimal" maxLength={9} aria-invalid={wrong} value={value} onChange={(e) => write(e.target.value)} />
          {wrong && <span className="text-xs text-destructive">{t.badScore}</span>}
        </label>
      )
    }
    return (
      <div key={person.id} data-slot="assignments-panel" className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-3">
        <div className="flex items-center gap-2">
          <div tabIndex={-1} data-focus="panel" className="min-w-0 flex-1 truncate text-base font-semibold outline-none">
            <bdi>{person.name}</bdi>
          </div>
          <Button type="button" variant="outline" onClick={() => { setOpenId(null); setFocus({ on: `open-${person.id}` }) }}>
            {t.close}
          </Button>
        </div>
        {!work ? (
          <div className="text-sm text-muted-foreground">{t[statusOf(person.id)]}</div>
        ) : (
          <>
            <div className="text-xs text-muted-foreground">
              {t.handedIn.replace("{when}", formatInstant(work.submittedAt!, lang, timeZone))}
            </div>
            {work.text && <div dir="auto" data-slot="assignments-work" className="max-h-60 overflow-auto rounded-lg bg-muted p-3 text-sm whitespace-pre-wrap">{work.text}</div>}
            {work.files.map((file) => (
              <FileName key={file.id} file={file} lang={lang} />
            ))}
            {newer && (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                <span className="flex-1 basis-40">{t.newWork}</span>
                <Button type="button" variant="outline" onClick={() => { setFocus({ on: "panel" }); marking.write(person.id, { version: work.version }) }}>
                  {t.readIt}
                </Button>
              </div>
            )}
            {task.rubric?.length ? (
              <>
                {task.rubric.map((criterion) =>
                  field(criterion.label, draft.rubric[criterion.id] ?? "", criterion.max, (text) =>
                    marking.write(person.id, { rubric: { ...draft.rubric, [criterion.id]: text } })
                  )
                )}
                <div data-slot="assignments-total" className="text-sm font-medium">
                  {total ? t.mark.replace("{score}", number(total.score)).replace("{max}", number(task.maxScore)) : t.noTotal}
                </div>
              </>
            ) : (
              field(t.score, draft.score, task.maxScore, (score) => marking.write(person.id, { score }))
            )}
            <label className="grid gap-1 text-sm">
              <span>{t.comment}</span>
              <Textarea dir="auto" rows={3} maxLength={4000} value={draft.comment} onChange={(e) => marking.write(person.id, { comment: e.target.value })} />
            </label>
            {outcome(person.id)}
            <Button type="button" className="h-11 self-end" aria-disabled={state.results[person.id]?.state === "sending"} onClick={() => void give([person.id])}>
              {t.returnOne}
            </Button>
          </>
        )}
      </div>
    )
  }

  return (
    <div ref={box} className={cn("grid items-start gap-3", open && "lg:grid-cols-2")}>
      <div className="flex min-w-0 flex-col gap-2">
        <div data-slot="assignments-counts" className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
          {(["turnedIn", "lateWork", "returned", "missing", "waiting"] as const).map((key) => (
            <span key={key} data-count={key}>{`${t[key]}: ${number(statuses.filter((s) => s === key).length)}`}</span>
          ))}
        </div>
        {!people.length && <div className="text-sm text-muted-foreground">{t.noPeople}</div>}
        <ul className="m-0 list-none divide-y rounded-xl border p-0">
          {people.map((person, i) => {
            const status = statuses[i]
            const returned = marking.returnedOf(person.id)
            return (
              <li key={person.id} data-person={person.id} data-status={status} className="m-0 flex flex-wrap items-center gap-x-2 p-2">
                <label className="flex size-11 items-center justify-center">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label={t.select.replace("{name}", person.name)}
                    disabled={!marking.workOf(person.id)}
                    checked={chosen.includes(person.id)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, person.id] : picked.filter((p) => p !== person.id))}
                  />
                </label>
                <button
                  type="button"
                  data-focus={`open-${person.id}`}
                  aria-expanded={openId === person.id}
                  className="min-h-11 min-w-0 flex-1 truncate rounded px-1 text-start text-sm font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  onClick={() => { setOpenId(person.id); setFocus({ on: "panel" }) }}
                >
                  <bdi>{person.name}</bdi>
                </button>
                <span className={cn("text-xs", status === "missing" && "text-destructive")}>
                  {t[status]}
                  {status === "returned" && returned && ` · ${number(returned.score)}/${number(task.maxScore)}`}
                </span>
                {state.drafts[person.id] && <span className="text-xs text-muted-foreground">{t.draft}</span>}
                {outcome(person.id)}
              </li>
            )
          })}
        </ul>
        <Button type="button" variant="outline" className="h-11 self-start" aria-disabled={sending || !chosen.length} aria-describedby={chosen.length ? undefined : `${id}-hint`} onClick={() => (chosen.length ? void give(chosen) : setFocus({ on: "hint" }))}>
          {t.returnMany.replace("{n}", number(chosen.length))}
        </Button>
        {!chosen.length && <div id={`${id}-hint`} role="status" tabIndex={-1} data-focus="hint" className="text-xs text-muted-foreground">{t.pick}</div>}
      </div>
      {open && panel(open)}
    </div>
  )
}
