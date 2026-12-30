"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import type { ChecklistStrings } from "./dictionary"
import { checkFile, dayOf, safeHref, type FileProblem } from "./logic"
import type { DocumentRecord, Requirement, Status } from "./types"
import type { Change, Problem } from "./use-checklist"

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all))

/** What has been picked or typed for one document and not yet saved. */
export type Draft = {
  file?: File
  expiresOn?: string
  fileProblem?: FileProblem
  /** Set while the "does not apply" reason is open. */
  skip?: string
  reason?: string
  /** The version the reviewer was looking at when they started. */
  seen?: number
  missing?: "expiry" | "past" | "reason" | "skip"
}

type Props = {
  requirement: Requirement
  record?: DocumentRecord
  status: Status
  today: number | null
  lang: string
  reviewer: boolean
  canSkip: boolean
  t: ChecklistStrings
  draft: Draft
  busy?: { progress: number; upload: boolean }
  problem?: Problem
  onDraft: (patch: Draft) => void
  onRun: (change: Change) => void
  onStop: () => void
}

const TONE: Record<Status, string> = {
  missing: "border-dashed",
  sent: "bg-muted",
  accepted: "border-primary text-primary",
  refused: "border-destructive text-destructive",
  expiring: "border-2 border-foreground",
  expired: "border-destructive text-destructive",
  skipped: "text-muted-foreground",
}

export function Row({ requirement, record, status, today, lang, reviewer, canSkip, t, draft, busy, problem, onDraft, onRun, onStop }: Props) {
  const input = React.useRef<HTMLInputElement>(null)
  const expiryId = React.useId()
  // The reason box takes the focus when it is opened by a press, not when it merely reappears.
  const opened = React.useRef(false)
  const version = record?.version ?? 0
  const file = record?.skipped ? undefined : record?.file
  const href = file?.url ? safeHref(file.url) : null
  const last = record?.expiresOn ? dayOf(record.expiresOn) : null
  const date =
    last === null ? record?.expiresOn : new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", { dateStyle: "medium", timeZone: "UTC" }).format(last * 86400000)
  // A refused or expired file cannot be taken as it is.
  const open = reviewer && !!file && record?.review !== "accepted" && record?.review !== "refused"
  const changed = draft.seen !== undefined && draft.seen !== version

  function pick(files: FileList | null) {
    const chosen = files?.[0]
    if (!chosen || busy) return
    const fileProblem = checkFile(chosen, requirement) ?? undefined
    onDraft({ file: fileProblem ? undefined : chosen, fileProblem, missing: undefined })
  }

  function send() {
    if (busy || !draft.file) return
    const expiresOn = requirement.needsExpiry ? (draft.expiresOn ?? "") : ""
    if (requirement.needsExpiry) {
      const day = dayOf(expiresOn)
      if (day === null) return onDraft({ missing: "expiry" })
      if (today !== null && day < today) return onDraft({ missing: "past" })
    }
    onDraft({ missing: undefined })
    onRun({ type: "upload", file: draft.file, expiresOn })
  }

  function review(verdict: "accept" | "refuse") {
    if (busy || changed) return
    const reason = verdict === "refuse" ? (draft.reason ?? "").trim() : ""
    if (verdict === "refuse" && !reason) return onDraft({ missing: "reason" })
    onDraft({ missing: undefined, seen: draft.seen ?? version })
    onRun({ type: "review", verdict, reason })
  }

  function skip() {
    if (busy) return
    const reason = (draft.skip ?? "").trim()
    if (!reason) return onDraft({ missing: "skip" })
    onDraft({ missing: undefined })
    onRun({ type: "skip", reason })
  }

  const alert = (text: string) => (
    <div role="alert" className="text-sm font-medium text-destructive">
      {text}
    </div>
  )

  return (
    <li data-item={requirement.id} data-status={status} className="m-0 flex flex-col gap-2 rounded-xl border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div data-slot="checklist-name" role="heading" aria-level={3} tabIndex={-1} className="font-semibold break-words outline-none focus-visible:underline">
            <bdi>{requirement.name}</bdi>
            {requirement.required === false ? <span className="ms-2 text-xs font-normal text-muted-foreground">{t.optional}</span> : null}
          </div>
          {requirement.hint ? <div dir="auto" className="text-sm break-words text-muted-foreground">{requirement.hint}</div> : null}
        </div>
        <span data-slot="checklist-status" className={`rounded-full border px-2 py-0.5 text-xs font-medium ${TONE[status]}`}>
          {t[status]}
        </span>
      </div>

      {file ? (
        <div className="text-sm break-words">
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => open && draft.seen === undefined && onDraft({ seen: version })} className="inline-flex min-h-10 items-center underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <bdi>{file.name}</bdi>
            </a>
          ) : (
            <span>
              <bdi>{file.name}</bdi>
              {file.url ? <span className="text-muted-foreground"> ({t.blocked})</span> : null}
            </span>
          )}
          {date ? <div className="text-muted-foreground">{fill(t.validUntil, { date })}</div> : null}
        </div>
      ) : null}
      {status === "refused" && record?.reason ? (
        <div data-slot="checklist-why" className="rounded-lg bg-muted p-2 text-sm break-words">
          <span className="font-semibold">{t.whyRefused}: </span>
          <bdi>{record.reason}</bdi>
        </div>
      ) : null}
      {record?.skipped ? (
        <div data-slot="checklist-why" className="rounded-lg bg-muted p-2 text-sm break-words">
          <span className="font-semibold">{t.whySkipped}: </span>
          <bdi>{record.skipped.reason}</bdi>
        </div>
      ) : null}

      {problem?.type === "beaten" ? alert(t.beaten) : null}
      {problem?.type === "lost" ? alert(t.lost) : null}
      {problem?.type === "refused" ? alert(`${t.refusedCall} ${problem.error ?? ""}`) : null}
      {draft.fileProblem
        ? alert(fill(t[draft.fileProblem], { types: (requirement.fileTypes ?? []).join(", "), mb: Math.round((requirement.maxBytes ?? 10_000_000) / 100_000) / 10 }))
        : null}

      {reviewer || (record?.skipped && !canSkip) ? null : record?.skipped ? (
        <Button type="button" variant="outline" className="h-11 self-start" data-act="undo" aria-disabled={!!busy} onClick={() => !busy && onRun({ type: "skip", reason: null })}>
          {t.undo}
        </Button>
      ) : (
        <div className="flex flex-col gap-2">
          <input ref={input} type="file" className="hidden" accept={requirement.fileTypes?.map((type) => `.${type}`).join(",")} onChange={(e) => { pick(e.target.files); e.target.value = "" }} />
          {draft.file ? (
            <div className="flex flex-col gap-2 rounded-lg border-2 border-dashed p-3">
              <div className="text-sm font-medium break-all">{fill(t.chosen, { name: draft.file.name })}</div>
              {requirement.needsExpiry ? (
                <div className="flex flex-col gap-1">
                  <label htmlFor={expiryId} className="text-sm">{t.expiry}</label>
                  <Input id={expiryId} type="date" className="h-11 w-full sm:w-56" value={draft.expiresOn ?? ""} readOnly={!!busy} aria-invalid={draft.missing === "expiry" || draft.missing === "past"} onChange={(e) => onDraft({ expiresOn: e.target.value, missing: undefined })} />
                  {draft.missing === "expiry" ? alert(t.needExpiry) : null}
                  {draft.missing === "past" ? alert(t.pastExpiry) : null}
                </div>
              ) : null}
              {busy ? <progress className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" max={1} value={busy.progress} aria-label={t.sending} /> : null}
              <div className="flex flex-wrap gap-2">
                <Button type="button" className="h-11" data-act="send" aria-disabled={!!busy} onClick={send}>
                  {busy ? t.sending : problem ? t.retry : t.send}
                </Button>
                <Button type="button" variant="ghost" className="h-11" data-act="discard" onClick={() => { if (busy) onStop(); else onDraft({ file: undefined, expiresOn: undefined, missing: undefined }) }}>
                  {busy ? t.stop : t.discard}
                </Button>
              </div>
            </div>
          ) : null}
          {draft.skip !== undefined ? (
            <div className="flex flex-col gap-2">
              <Textarea data-slot="checklist-skip" rows={2} maxLength={500} ref={(box) => { if (box && opened.current) { opened.current = false; box.focus() } }} value={draft.skip} readOnly={!!busy} aria-label={t.skipReason} placeholder={t.skipReason} aria-invalid={draft.missing === "skip"} onChange={(e) => onDraft({ skip: e.target.value, missing: undefined })} />
              {draft.missing === "skip" ? alert(t.needReason) : null}
              <div className="flex flex-wrap gap-2">
                <Button type="button" className="h-11" data-act="skip-save" aria-disabled={!!busy} onClick={skip}>{t.skipSave}</Button>
                <Button type="button" variant="ghost" className="h-11" data-act="skip-cancel" onClick={() => !busy && onDraft({ skip: undefined, missing: undefined })}>{t.cancel}</Button>
              </div>
            </div>
          ) : draft.file ? null : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={file ? "outline" : "default"} className="h-11" data-act="choose" aria-disabled={!!busy} onClick={() => !busy && input.current?.click()}>
                {file ? t.replace : t.choose}
              </Button>
              {canSkip && !file ? (
                <Button type="button" variant="ghost" className="h-11" data-act="skip" aria-disabled={!!busy} onClick={() => { if (!busy) { opened.current = true; onDraft({ skip: "" }) } }}>{t.skip}</Button>
              ) : null}
            </div>
          )}
        </div>
      )}

      {open ? (
        <div className="flex flex-col gap-2 border-t pt-3">
          {changed ? (
            <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border-2 border-destructive p-3 text-sm font-medium">
              {t.changed}
              <Button type="button" variant="outline" className="h-11" data-act="looked" onClick={() => onDraft({ seen: version })}>{t.looked}</Button>
            </div>
          ) : null}
          <Textarea data-slot="checklist-reason" rows={2} maxLength={500} value={draft.reason ?? ""} readOnly={!!busy} aria-label={t.reason} placeholder={t.reason} aria-invalid={draft.missing === "reason"} onChange={(e) => onDraft({ reason: e.target.value, seen: draft.seen ?? version, missing: undefined })} />
          {draft.missing === "reason" ? alert(t.needReason) : null}
          <div className="flex flex-wrap gap-2">
            {status !== "expired" ? (
              <Button type="button" className="h-11 flex-1 sm:flex-none" data-act="accept" aria-disabled={!!busy || changed} onClick={() => review("accept")}>{t.accept}</Button>
            ) : null}
            <Button type="button" variant="destructive" className="h-11 flex-1 sm:flex-none" data-act="refuse" aria-disabled={!!busy || changed} onClick={() => review("refuse")}>{t.refuse}</Button>
          </div>
        </div>
      ) : null}
      <div role="status" className="text-sm text-muted-foreground">{busy && !busy.upload ? t.working : ""}</div>
    </li>
  )
}
