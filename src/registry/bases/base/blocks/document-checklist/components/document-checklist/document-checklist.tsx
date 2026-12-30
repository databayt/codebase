"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { cn } from "@/lib/utils"

import { CHECKLIST_DICTIONARY, type ChecklistLang, type ChecklistStrings } from "./dictionary"
import { dayIn, progressOf, statusOf } from "./logic"
import { fill, Row, type Draft } from "./row"
import type { DocumentRecord, Requirement } from "./types"
import { useChecklist, type Actions, type Change } from "./use-checklist"

export type DocumentChecklistProps = Actions & {
  /** The person or company the documents belong to. Changing it starts afresh. */
  subjectId: string
  requirements: Requirement[]
  records: DocumentRecord[]
  mode?: "owner" | "reviewer"
  /** An instant from your server, never the browser clock. */
  now: string
  /** IANA name. It decides which day "today" is. */
  timeZone: string
  /** Days before expiry that count as expiring soon. */
  soonDays?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ChecklistLang
  strings?: Partial<ChecklistStrings>
  className?: string
}

export function DocumentChecklist(props: DocumentChecklistProps) {
  // A refusal that arrives after the screen moved on to someone else is still said.
  const [late, setLate] = React.useState("")
  const [subject, setSubject] = React.useState(props.subjectId)
  if (subject !== props.subjectId) {
    setSubject(props.subjectId)
    setLate("")
  }
  return <Checklist key={props.subjectId} {...props} late={late} onLate={setLate} />
}

function Checklist({ subjectId, requirements, records, mode = "owner", now, timeZone, soonDays = 30, lang, strings, className, onUpload, onSkip, onReview, late, onLate }: DocumentChecklistProps & { late: string; onLate: (text: string) => void }) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...CHECKLIST_DICTIONARY[locale], ...strings }
  const store = useChecklist(subjectId, records, { onUpload, onSkip, onReview })
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [notice, setNotice] = React.useState("")

  const today = dayIn(now, timeZone)
  const status = (id: string) => statusOf(store.record(id), today, soonDays)
  const count = progressOf(requirements, status)
  const patch = (id: string, change: Draft) => {
    setDrafts((all) => ({ ...all, [id]: { ...all[id], ...change } }))
    if ("file" in change) store.forget(id)
  }

  // An answer may come much later: it reads the list as it is then.
  const listed = React.useRef(requirements)
  React.useLayoutEffect(() => {
    listed.current = requirements
  })

  async function run(requirement: Requirement, change: Change) {
    setNotice("")
    onLate("")
    const outcome = await store.run(requirement.id, change)
    if (!outcome) return
    if (outcome.type !== "done") {
      // Said above the list when its own row can no longer say it.
      if (!outcome.gone && listed.current.some((r) => r.id === requirement.id)) return
      // An upload stopped by leaving the screen is not a failure to report.
      if (outcome.gone && outcome.type === "lost" && change.type === "upload") return
      const why = outcome.type === "lost" ? t.noAnswer : outcome.type === "beaten" ? t.beaten : (outcome.error ?? "")
      onLate(fill(t.late, { name: requirement.name, why }))
      return
    }
    if (outcome.gone) return
    // Only what was just saved is cleared.
    setDrafts((all) => {
      const next = { ...all[requirement.id] }
      const done = change.type === "upload" ? (["file", "expiresOn", "reason", "seen"] as const) : change.type === "skip" ? (["skip"] as const) : (["reason", "seen"] as const)
      for (const key of done) delete next[key]
      return { ...all, [requirement.id]: next }
    })
    setNotice(fill(t.done, { name: requirement.name, status: t[statusOf(outcome.record, today, soonDays)] }))
  }

  const root = React.useRef<HTMLDivElement>(null)
  const held = React.useRef<{ element: HTMLElement; item: string } | null>(null)
  React.useLayoutEffect(() => {
    // A control that left the page took the focus with it: keep it close by.
    const was = held.current
    if (!was || was.element.isConnected || document.activeElement !== document.body) return
    held.current = null
    const row = root.current?.querySelector(`[data-item="${CSS.escape(was.item)}"] [data-slot=checklist-name]`)
    ;(row instanceof HTMLElement ? row : root.current)?.focus()
  })

  const unsaved =
    Object.keys(store.busy).length > 0 ||
    requirements.some((r) => {
      const draft = drafts[r.id]
      if (!draft) return false
      const record = store.record(r.id)
      // Text that no control on screen can send any more is nothing to lose.
      if (mode === "owner") return !!draft.file || (!!draft.skip?.trim() && !record?.skipped)
      return !!draft.reason?.trim() && record?.review !== "accepted" && record?.review !== "refused"
    })
  React.useEffect(() => {
    if (!unsaved) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [unsaved])

  const summary = [
    !count.total ? t.none : fill(count.done === count.total ? t.allDone : t.progress, count),
    count.waiting ? fill(t.waiting, { n: count.waiting }) : "",
    count.todo ? fill(t.todo, { n: count.todo }) : "",
    count.soon ? fill(t.soon, { n: count.soon }) : "",
  ]

  return (
    <div
      ref={root}
      tabIndex={-1}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="document-checklist"
      onFocusCapture={(event) => {
        const element = event.target as HTMLElement
        held.current = { element, item: element.closest("[data-item]")?.getAttribute("data-item") ?? "" }
      }}
      className={cn("flex w-full flex-col gap-3 p-4 text-start text-foreground outline-none", className)}
    >
      <div className="text-lg font-semibold">{t.title}</div>
      <div data-slot="checklist-progress" className="text-sm">{summary.filter(Boolean).join(" ")}</div>
      {count.total ? <progress className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" max={count.total} value={count.done} aria-label={summary[0]} /> : null}
      <div role="status" data-slot="checklist-notice" className={notice ? "text-sm font-medium" : "sr-only"}>{notice}</div>
      {late ? (
        <div role="alert" data-slot="checklist-late" className="rounded-lg border-2 border-destructive p-3 text-sm font-medium">{late}</div>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {requirements.map((requirement) => (
          <Row
            key={requirement.id}
            requirement={requirement}
            record={store.record(requirement.id)}
            status={status(requirement.id)}
            today={today}
            lang={locale}
            reviewer={mode === "reviewer"}
            canSkip={!!requirement.canSkip && !!onSkip}
            t={t}
            draft={drafts[requirement.id] ?? {}}
            busy={store.busy[requirement.id]}
            problem={store.problems[requirement.id]}
            onDraft={(change) => patch(requirement.id, change)}
            onRun={(change) => void run(requirement, change)}
            onStop={() => store.stop(requirement.id)}
          />
        ))}
      </ul>
    </div>
  )
}
