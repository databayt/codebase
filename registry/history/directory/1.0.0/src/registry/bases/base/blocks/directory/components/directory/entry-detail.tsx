"use client"

import * as React from "react"
import { Copy, Mail, Pencil, Phone, Trash2 } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { DirectoryStrings } from "./dictionary"
import { mailHref, telHref } from "./logic"
import type { ContactPoint, DirectoryEntry, DirectoryKind } from "./types"

type Props = {
  t: DirectoryStrings
  entry: DirectoryEntry
  kinds: DirectoryKind[]
  onEdit?: () => void
  /** Resolves to a reason when the record could not be removed. */
  onRemove?: () => Promise<string | void>
}

export function EntryDetail({ t, entry, kinds, onEdit, onRemove }: Props) {
  const [asking, setAsking] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState("")
  const [copied, setCopied] = React.useState("")
  const running = React.useRef(false)
  const trigger = React.useRef<HTMLButtonElement>(null)

  async function copy(value: string) {
    setCopied("")
    try {
      await navigator.clipboard.writeText(value)
      setCopied(t.copied)
    } catch {
      setCopied(t.copyFailed)
    }
  }

  async function remove() {
    if (running.current) return
    running.current = true
    setBusy(true)
    setFailure("")
    const reason = await onRemove!()
    running.current = false
    setBusy(false)
    if (reason) setFailure(reason)
  }

  function keep() {
    setAsking(false)
    requestAnimationFrame(() => trigger.current?.focus())
  }

  const points = (title: string, list: ContactPoint[], Icon: typeof Phone, href: typeof telHref) =>
    list.length > 0 && (
      <div role="group" aria-label={title} className="flex flex-col gap-1">
        <div className="text-xs font-medium text-muted-foreground">{title}</div>
        {list.map((point, i) => {
          const link = href(point.value)
          return (
            <div key={i} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <bdi dir="ltr" className="block text-sm break-all">
                  {point.value}
                </bdi>
                <bdi className="block text-xs text-muted-foreground empty:hidden">{point.label}</bdi>
              </div>
              {link && (
                <a href={link} aria-label={`${title}: ${point.value}`} className={cn(buttonVariants({ variant: "outline", size: "icon" }))}>
                  <Icon aria-hidden />
                </a>
              )}
              <Button type="button" variant="ghost" size="icon" aria-label={t.copy.replace("{value}", () => point.value)} onClick={() => void copy(point.value)}>
                <Copy aria-hidden />
              </Button>
            </div>
          )
        })}
      </div>
    )

  const facts = [
    [t.organisation, entry.organisation],
    [t.address, entry.address],
    [t.note, entry.note],
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 tabIndex={-1} data-heading className="m-0 text-xl font-semibold tracking-normal break-words text-foreground outline-none">
          <bdi>{entry.name}</bdi>
        </h2>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {kinds.find((k) => k.id === entry.kind)?.label}
          {entry.tags.map((tag) => (
            <bdi key={tag} className="rounded-full border px-2 py-0.5">
              {tag}
            </bdi>
          ))}
        </div>
      </div>
      {points(t.phones, entry.phones, Phone, telHref)}
      {points(t.emails, entry.emails, Mail, mailHref)}
      {facts.map(
        ([title, value]) =>
          value && (
            <div key={title} className="flex flex-col gap-1">
              <div className="text-xs font-medium text-muted-foreground">{title}</div>
              <div dir="auto" className="text-sm break-words whitespace-pre-line">
                {value}
              </div>
            </div>
          )
      )}
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {copied}
      </div>
      <div className="flex flex-wrap gap-2">
        {onEdit && (
          <Button type="button" variant="outline" data-edit disabled={busy} onClick={onEdit}>
            <Pencil aria-hidden />
            {t.edit}
          </Button>
        )}
        {onRemove && !asking && (
          <Button type="button" ref={trigger} variant="ghost" className="text-destructive" onClick={() => setAsking(true)}>
            <Trash2 aria-hidden />
            {t.remove}
          </Button>
        )}
      </div>
      {asking && onRemove && (
        <div role="group" data-ask onKeyDown={(e) => e.key === "Escape" && !busy && keep()} className="flex flex-wrap justify-end gap-2 rounded-lg bg-muted p-3 text-sm">
          <div className="w-full">{t.removeAsk.replace("{name}", () => entry.name)}</div>
          <Button type="button" variant="outline" autoFocus disabled={busy} onClick={keep}>
            {t.keep}
          </Button>
          <Button type="button" variant="destructive" aria-disabled={busy} onClick={() => void remove()}>
            {t.confirmRemove}
          </Button>
        </div>
      )}
      {failure && (
        <div role="alert" className="text-sm text-destructive">
          {failure}
        </div>
      )}
    </div>
  )
}
