"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import type { ProfileStrings } from "./dictionary"
import { checkFile, newKey } from "./logic"
import type { Part, Visibility } from "./types"
import type { Draft, Problem } from "./use-profile"

type Props = {
  draft: Draft
  /** Set when the part changed elsewhere since the editing began. */
  newer?: Part
  busy: boolean
  problem?: Problem
  canUpload: boolean
  t: ProfileStrings
  onChange: (value: Part) => void
  onSave: () => void
  onCancel: () => void
  onRebase: (keepMine: boolean) => void
  onUpload: (file: File) => void
  onDropUpload: () => void
}

const VISIBILITY: Visibility[] = ["public", "members", "private"]

export function PartEditor({ draft, newer, busy, problem, canUpload, t, onChange, onSave, onCancel, onRebase, onUpload, onDropUpload }: Props) {
  const { value, upload } = draft
  const input = React.useRef<HTMLInputElement>(null)
  const [bad, setBad] = React.useState("")
  const [tried, setTried] = React.useState(false)
  const nameless = value.kind === "header" && !value.name.trim()

  const set = (next: Part) => !busy && onChange(next)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setTried(true)
    // A picked file that is not in yet would be lost by saving now.
    if (!busy && !newer && !upload && !nameless) onSave()
  }

  function pick(file: File | undefined) {
    if (!file || busy) return
    const wrong = checkFile(file, value.kind === "header" ? "photo" : "file")
    setBad(wrong ? t[wrong] : "")
    if (!wrong) onUpload(file)
  }

  const field = (label: string, text: string, onText: (next: string) => void, more?: { rows?: number; ltr?: boolean; max?: number }) => (
    <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
      {label}
      {more?.rows ? (
        <Textarea rows={more.rows} maxLength={more.max ?? 4000} dir="auto" value={text} readOnly={busy} onChange={(e) => onText(e.target.value)} />
      ) : (
        <Input className="h-11 text-start" maxLength={more?.max ?? 200} dir={more?.ltr ? "ltr" : "auto"} value={text} readOnly={busy} onChange={(e) => onText(e.target.value)} />
      )}
    </label>
  )

  const visibility = (label: string, current: Visibility, onPick: (next: Visibility) => void) => (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <select data-field="visibility" className="h-11 rounded-md border border-input bg-background px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-56" value={current} onChange={(e) => onPick(VISIBILITY.find((v) => v === e.target.value) ?? "private")}>
        {VISIBILITY.map((v) => (
          <option key={v} value={v}>
            {t[v]}
          </option>
        ))}
      </select>
    </label>
  )

  const button = (act: string, label: string, onClick: () => void, variant: "outline" | "ghost" = "outline") => (
    <Button type="button" variant={variant} className="h-11 self-start" data-act={act} aria-disabled={busy} onClick={() => !busy && onClick()}>
      {label}
    </Button>
  )

  const row = "flex flex-col gap-2 rounded-lg border p-3"

  return (
    <form onSubmit={submit} data-slot="profile-editor" className="flex flex-col gap-3">
      {value.kind === "header" ? (
        <>
          {field(t.name, value.name, (name) => set({ ...value, name }), { max: 120 })}
          {tried && nameless ? <div role="alert" className="text-sm text-destructive">{t.needName}</div> : null}
          {field(t.headlineField, value.headline, (headline) => set({ ...value, headline }))}
          {value.links.map((link, i) => {
            const patch = (next: Partial<typeof link>) => set({ ...value, links: value.links.map((l, at) => (at === i ? { ...l, ...next } : l)) })
            return (
              <div key={link.id} data-slot="profile-link" className={row}>
                {field(t.label, link.label, (label) => patch({ label }), { max: 60 })}
                {field(t.address, link.url, (url) => patch({ url }), { ltr: true, max: 500 })}
                {button("remove-row", t.remove, () => set({ ...value, links: value.links.filter((_, at) => at !== i) }), "ghost")}
              </div>
            )
          })}
          {button("add-row", t.addLink, () => set({ ...value, links: [...value.links, { id: newKey(), label: "", url: "" }] }))}
          {visibility(t.linksVisibility, value.linksVisibility, (linksVisibility) => set({ ...value, linksVisibility }))}
        </>
      ) : null}
      {value.kind === "text" ? field(t.text, value.text, (text) => set({ ...value, text }), { rows: 6 }) : null}
      {value.kind === "tags" ? field(t.onePerLine, value.tags.join("\n"), (text) => set({ ...value, tags: text.split("\n") }), { rows: 6 }) : null}
      {value.kind === "entries" ? (
        <>
          {value.entries.map((entry, i) => {
            const patch = (next: Partial<typeof entry>) => set({ ...value, entries: value.entries.map((e, at) => (at === i ? { ...e, ...next } : e)) })
            return (
              <div key={entry.id} data-slot="profile-entry" className={row}>
                {field(t.title, entry.title, (title) => patch({ title }))}
                {field(t.where, entry.place, (place) => patch({ place }))}
                {field(t.period, entry.period, (period) => patch({ period }), { max: 60 })}
                {field(t.details, entry.text, (text) => patch({ text }), { rows: 2 })}
                {button("remove-row", t.remove, () => set({ ...value, entries: value.entries.filter((_, at) => at !== i) }), "ghost")}
              </div>
            )
          })}
          {button("add-row", t.addEntry, () => set({ ...value, entries: [...value.entries, { id: newKey(), title: "", place: "", period: "", text: "" }] }))}
        </>
      ) : null}
      {value.kind === "files"
        ? value.files.map((file, i) => (
            <div key={file.id} data-slot="profile-file" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2">
              <bdi className="min-w-0 break-all">{file.name}</bdi>
              {button("remove-row", t.remove, () => set({ ...value, files: value.files.filter((_, at) => at !== i) }), "ghost")}
            </div>
          ))
        : null}

      {canUpload && (value.kind === "header" || value.kind === "files") ? (
        <div className="flex flex-col items-start gap-1">
          <input ref={input} type="file" className="hidden" accept={value.kind === "header" ? "image/png,image/jpeg,image/webp" : undefined} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = "" }} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-11" data-act="choose-file" aria-disabled={busy} onClick={() => !busy && input.current?.click()}>
              {value.kind === "header" ? t.choosePhoto : t.addFile}
            </Button>
            {value.kind === "header" && value.photoUrl ? button("remove-photo", t.removePhoto, () => set({ ...value, photoUrl: undefined }), "ghost") : null}
          </div>
          {upload ? (
            <div data-slot="profile-upload" className="flex w-full flex-col items-start gap-1 text-sm">
              <bdi className="break-all">{upload.file.name}</bdi>
              {upload.failed ? (
                <>
                  <div role="alert" className="text-destructive">{t.uploadFailed} {upload.error}</div>
                  {button("retry-file", t.retry, () => onUpload(upload.file))}
                </>
              ) : (
                <progress className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" max={1} value={upload.progress} aria-label={t.uploading} />
              )}
              {button("drop-file", t.remove, onDropUpload, "ghost")}
            </div>
          ) : null}
          {bad ? <div role="alert" className="text-sm text-destructive">{bad}</div> : null}
        </div>
      ) : null}
      {value.kind === "header" ? null : visibility(t.visibility, value.visibility, (next) => set({ ...value, visibility: next }))}

      {newer ? (
        <div role="alert" data-slot="profile-conflict" className="flex flex-col gap-2 rounded-lg border-2 border-destructive p-3 text-sm font-medium">
          {t.beaten}
          <div className="flex flex-wrap gap-2">
            {button("keep-mine", t.keepMine, () => onRebase(true))}
            {button("use-theirs", t.useTheirs, () => onRebase(false))}
          </div>
        </div>
      ) : null}
      {problem ? (
        <div role="alert" data-slot="profile-problem" className="text-sm font-medium text-destructive">
          {problem.type === "lost" ? t.lost : `${t.refused} ${problem.error ?? ""}`}
        </div>
      ) : null}
      {tried && upload ? <div role="alert" className="text-sm text-destructive">{t.waitUpload}</div> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" data-act="save" aria-disabled={busy || !!newer}>
          {busy ? t.saving : t.save}
        </Button>
        {button("cancel", draft.confirm ? t.discard : t.cancel, onCancel, "ghost")}
      </div>
    </form>
  )
}
