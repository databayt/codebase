"use client"

import * as React from "react"
import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

import type { DirectoryStrings } from "./dictionary"
import type { Draft, Duplicate } from "./logic"
import type { ContactPoint, DirectoryKind } from "./types"

type Props = {
  t: DirectoryStrings
  title: string
  draft: Draft
  kinds: DirectoryKind[]
  duplicates: Duplicate[]
  busy: boolean
  failure: string
  unnamed: boolean
  submitLabel: string
  onChange: (changes: Partial<Draft>) => void
  onSubmit: () => void
  onCancel: () => void
  onOpen: (id: string) => void
  children?: React.ReactNode
}

const field = "flex min-w-0 flex-col gap-1 text-sm font-medium"

export function EntryForm({ t, title, draft, kinds, duplicates, busy, failure, unnamed, submitLabel, onChange, onSubmit, onCancel, onOpen, children }: Props) {
  const name = React.useRef<HTMLInputElement>(null)

  const rows = (key: "phones" | "emails", word: string, add: string) => {
    const list = draft[key]
    const set = (i: number, changes: Partial<ContactPoint>) =>
      onChange({ [key]: list.map((row, at) => (at === i ? { ...row, ...changes } : row)) })
    return (
      <div role="group" aria-label={key === "phones" ? t.phones : t.emails} data-rows={key} className="flex flex-col gap-2">
        <div className="text-sm font-medium">{key === "phones" ? t.phones : t.emails}</div>
        {list.map((row, i) => {
          const n = String(i + 1)
          return (
            <div key={i} className="flex gap-2">
              <Input
                aria-label={t.label.replace("{n}", n)}
                placeholder={t.label.replace("{n}", n)}
                className="h-10 w-24 shrink-0"
                maxLength={40}
                value={row.label}
                readOnly={busy}
                onChange={(e) => set(i, { label: e.target.value })}
              />
              <Input
                aria-label={word.replace("{n}", n)}
                type={key === "phones" ? "tel" : "email"}
                dir="ltr"
                className="h-10 min-w-0 flex-1 rtl:text-right"
                maxLength={254}
                value={row.value}
                readOnly={busy}
                onChange={(e) => set(i, { value: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                disabled={busy}
                aria-label={t.removeRow.replace("{name}", word.replace("{n}", n))}
                onClick={() => {
                  const left = list.filter((_, at) => at !== i)
                  onChange({ [key]: left.length ? left : [{ label: "", value: "" }] })
                }}
              >
                <X aria-hidden />
              </Button>
            </div>
          )
        })}
        <Button type="button" variant="ghost" className="self-start" disabled={busy || list.length >= 10} onClick={() => onChange({ [key]: [...list, { label: "", value: "" }] })}>
          <Plus aria-hidden />
          {add}
        </Button>
      </div>
    )
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (!draft.name.trim()) name.current?.focus()
        onSubmit()
      }}
      className="flex flex-col gap-3"
    >
      <h2 tabIndex={-1} data-heading className="m-0 text-lg font-semibold tracking-normal text-foreground outline-none">
        {title}
      </h2>
      {children}
      <label className={field}>
        {t.name}
        <Input ref={name} name="name" dir="auto" className="h-10" maxLength={200} value={draft.name} readOnly={busy} aria-invalid={unnamed || undefined} onChange={(e) => onChange({ name: e.target.value })} />
      </label>
      <label className={field}>
        {t.kind}
        <NativeSelect name="kind" className="w-full" value={draft.kind} disabled={busy} onChange={(e) => onChange({ kind: e.target.value })}>
          {kinds.map((k) => (
            <NativeSelectOption key={k.id} value={k.id}>
              {k.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      {rows("phones", t.phone, t.addPhone)}
      {rows("emails", t.email, t.addEmail)}
      <label className={field}>
        {t.organisation}
        <Input name="organisation" dir="auto" className="h-10" maxLength={200} value={draft.organisation} readOnly={busy} onChange={(e) => onChange({ organisation: e.target.value })} />
      </label>
      <label className={field}>
        {t.address}
        <Textarea name="address" dir="auto" maxLength={500} value={draft.address} readOnly={busy} onChange={(e) => onChange({ address: e.target.value })} />
      </label>
      <label className={field}>
        {t.tags}
        <Input name="tags" dir="auto" className="h-10" maxLength={300} value={draft.tags} readOnly={busy} onChange={(e) => onChange({ tags: e.target.value })} />
        <span className="text-xs font-normal text-muted-foreground">{t.tagsHint}</span>
      </label>
      <label className={field}>
        {t.note}
        <Textarea name="note" dir="auto" maxLength={4000} value={draft.note} readOnly={busy} onChange={(e) => onChange({ note: e.target.value })} />
      </label>

      {duplicates.length > 0 && (
        <div role="status" data-duplicates className="flex flex-col items-start gap-1 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <div className="font-medium">{t.duplicate}</div>
          {duplicates.slice(0, 3).map(({ entry, value }) => (
            <div key={entry.id} className="flex flex-wrap items-center gap-x-2">
              <Button type="button" variant="link" className="h-auto min-h-8 px-0 whitespace-normal" disabled={busy} onClick={() => onOpen(entry.id)}>
                {t.openDuplicate.replace("{name}", () => entry.name)}
              </Button>
              <bdi dir="ltr" className="text-muted-foreground">
                {value}
              </bdi>
            </div>
          ))}
        </div>
      )}
      {(failure || unnamed) && (
        <div role="alert" className="text-sm text-destructive">
          {failure || t.nameNeeded}
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" data-cancel disabled={busy} onClick={onCancel}>
          {t.cancel}
        </Button>
        <Button type="submit" aria-disabled={busy}>
          {busy ? t.saving : submitLabel}
        </Button>
      </div>
    </form>
  )
}
