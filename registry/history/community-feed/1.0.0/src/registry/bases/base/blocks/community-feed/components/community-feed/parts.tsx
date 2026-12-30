"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import type { FeedStrings } from "./dictionary"
import { linkParts, settle } from "./logic"
import type { Report, ReportReason, Result } from "./types"

export function Body({ text }: { text: string }) {
  return (
    <div dir="auto" className="text-start text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
      {linkParts(text).map((part, i) =>
        part.href ? (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {part.text}
          </a>
        ) : (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        )
      )}
    </div>
  )
}

/** One write at a time. Returns the error to show, or null. */
export function useOnce(t: FeedStrings) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const running = React.useRef(false)
  async function run(job: () => Promise<{ ok: boolean; error?: string }>) {
    if (running.current) return false
    running.current = true
    setBusy(true)
    setError(null)
    const result = await settle(job)
    running.current = false
    setBusy(false)
    if (!result.ok) setError(result.error ?? t.failed)
    return result.ok
  }
  return { busy, error, run }
}

export function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="text-sm text-destructive">
      {children}
    </div>
  )
}

const REASONS: ReportReason[] = ["spam", "abuse", "off-topic", "other"]

function Action({
  id,
  label,
  about,
  busy,
  onClick,
}: {
  id: string
  label: string
  about: string
  busy: boolean
  onClick: (event: React.MouseEvent<HTMLElement>) => void
}) {
  return (
    <Button variant="ghost" size="sm" data-action={id} aria-label={`${label}: ${about}`} disabled={busy} onClick={onClick}>
      {label}
    </Button>
  )
}

export type ItemMenuProps = {
  t: FeedStrings
  text: string
  /** Who and what, so each button has its own name. */
  about: string
  mine: boolean
  onEdit?: (text: string) => Promise<Result>
  onDelete?: () => Promise<Result>
  onReport?: (report: Pick<Report, "reason" | "note">) => Promise<Result>
  pinned?: boolean
  onPin?: () => Promise<Result>
  onRemove?: () => Promise<Result>
  /** Called once the item has left the screen, to place focus. */
  onGone: () => void
  children?: React.ReactNode
}

/** The text of a post or comment and everything that can be done to it. */
export function Item({ t, text, about, mine, onEdit, onDelete, onReport, pinned, onPin, onRemove, onGone, children }: ItemMenuProps) {
  const [mode, setMode] = React.useState<"edit" | "delete" | "remove" | "report" | null>(null)
  const [draft, setDraft] = React.useState("")
  const [reason, setReason] = React.useState<ReportReason>("spam")
  const [note, setNote] = React.useState("")
  const { busy, error, run } = useOnce(t)
  const opener = React.useRef("")
  const host = React.useRef<HTMLDivElement>(null)
  const name = React.useId()

  function open(next: typeof mode, event: React.MouseEvent<HTMLElement>) {
    opener.current = event.currentTarget.dataset.action ?? ""
    if (next === "edit") setDraft(text)
    setMode(next)
  }
  function close() {
    setMode(null)
    // The trigger is rendered again after this paint.
    requestAnimationFrame(() =>
      host.current?.querySelector<HTMLElement>(`[data-action="${opener.current}"]`)?.focus()
    )
  }

  const named = { about, busy }

  return (
    <div ref={host} className="flex flex-col gap-2">
      {mode === "edit" ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={async (event) => {
            event.preventDefault()
            const next = draft.trim()
            if (next && (await run(() => onEdit!(next)))) close()
          }}
        >
          <Textarea autoFocus dir="auto" aria-label={t.editText} value={draft} readOnly={busy} onChange={(e) => setDraft(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy || !draft.trim()}>
              {t.save}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={close}>
              {t.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <Body text={text} />
      )}
      {children}
      {(mode === "delete" || mode === "remove") && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span role="alert">{mode === "delete" ? t.confirmDelete : t.confirmRemove}</span>
          <Button
            size="sm"
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              if (await run(mode === "delete" ? onDelete! : onRemove!)) onGone()
            }}
          >
            {mode === "delete" ? t.delete : t.remove}
          </Button>
          <Button size="sm" variant="ghost" autoFocus disabled={busy} onClick={close}>
            {t.cancel}
          </Button>
        </div>
      )}
      {mode === "report" && (
        <form
          className="flex flex-col gap-2 rounded-lg border p-3"
          onSubmit={async (event) => {
            event.preventDefault()
            await run(() => onReport!({ reason, note: note.trim() || undefined }))
          }}
        >
          <fieldset className="flex min-w-0 flex-col gap-1 text-sm">
            <legend className="mb-1 font-medium">{t.reason}</legend>
            {REASONS.map((id, i) => (
              <label key={id} className="flex items-center gap-2 py-1">
                <input type="radio" name={name} autoFocus={i === 0} checked={reason === id} onChange={() => setReason(id)} className="accent-primary" />
                {t.reasons[id]}
              </label>
            ))}
          </fieldset>
          <Textarea dir="auto" aria-label={t.note} placeholder={t.note} value={note} maxLength={500} readOnly={busy} onChange={(e) => setNote(e.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              {t.sendReport}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={close}>
              {t.cancel}
            </Button>
          </div>
        </form>
      )}
      {error && <Alert>{error}</Alert>}
      {!mode && (
        <div className="-ms-2 flex flex-wrap">
          {mine && onEdit && <Action {...named} id="edit" label={t.edit} onClick={(e) => open("edit", e)} />}
          {mine && onDelete && <Action {...named} id="delete" label={t.delete} onClick={(e) => open("delete", e)} />}
          {!mine && onReport && <Action {...named} id="report" label={t.report} onClick={(e) => open("report", e)} />}
          {onPin && (
            <Action
              {...named}
              id="pin"
              label={pinned ? t.unpin : t.pin}
              onClick={async (e) => {
                opener.current = e.currentTarget.dataset.action ?? ""
                await run(onPin)
                // The button was disabled and the post may have moved: put focus back.
                close()
              }}
            />
          )}
          {onRemove && <Action {...named} id="remove" label={t.remove} onClick={(e) => open("remove", e)} />}
        </div>
      )}
    </div>
  )
}
