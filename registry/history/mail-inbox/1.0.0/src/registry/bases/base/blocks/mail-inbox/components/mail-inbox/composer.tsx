"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import type { MailInboxStrings } from "./dictionary"
import type { MailDraft } from "./mail"

/** The form for a new message, a reply or a forward. Its text lives in the parent. */
export function Composer({
  t,
  draft,
  busy,
  error,
  asking,
  onChange,
  onSend,
  onCancel,
  onDiscard,
  onKeep,
}: {
  t: MailInboxStrings
  draft: MailDraft
  busy: boolean
  error: string | null
  /** Waiting for the user to decide about an unsent draft. */
  asking: boolean
  onChange: (draft: MailDraft) => void
  onSend: () => void
  onCancel: () => void
  onDiscard: () => void
  onKeep: () => void
}) {
  const id = React.useId()
  const first = React.useRef<HTMLInputElement>(null)
  const body = React.useRef<HTMLTextAreaElement>(null)

  // A reply already knows its recipient, so writing starts in the body, above the quote.
  const startInBody = React.useRef(Boolean(draft.to))
  React.useEffect(() => {
    const target = startInBody.current ? body.current : first.current
    target?.focus()
    if (startInBody.current) body.current?.setSelectionRange(0, 0)
  }, [])

  // The safe answer takes focus when the question appears.
  const question = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (asking) question.current?.querySelector("button")?.focus()
  }, [asking])

  const line = (name: "to" | "cc" | "subject", label: string) => (
    <div className="flex items-center gap-2 border-b px-3">
      <label htmlFor={`${id}-${name}`} className="w-16 shrink-0 text-xs text-muted-foreground">
        {label}
      </label>
      <Input
        ref={name === "to" ? first : undefined}
        id={`${id}-${name}`}
        dir={name === "subject" ? "auto" : "ltr"}
        inputMode={name === "subject" ? "text" : "email"}
        autoComplete="off"
        value={draft[name]}
        readOnly={busy}
        onChange={(event) => onChange({ ...draft, [name]: event.target.value })}
        className="border-0 bg-transparent px-1 shadow-none rtl:text-right dark:bg-transparent"
      />
    </div>
  )

  return (
    <form
      noValidate
      aria-label={t.newMessage}
      aria-busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        onSend()
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel()
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.preventDefault()
          onSend()
        }
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      {line("to", t.to)}
      {line("cc", t.cc)}
      {line("subject", t.subject)}
      <Textarea
        ref={body}
        aria-label={t.body}
        dir="auto"
        value={draft.body}
        readOnly={busy}
        onChange={(event) => onChange({ ...draft, body: event.target.value })}
        className="min-h-32 flex-1 resize-none field-sizing-fixed rounded-none border-0 bg-transparent p-3 shadow-none dark:bg-transparent"
      />
      {error && (
        <div role="alert" className="px-3 pb-2 text-sm break-words text-destructive">
          {error}
        </div>
      )}
      {asking ? (
        <div key="ask" ref={question} role="group" aria-labelledby={`${id}-ask`} className="flex flex-wrap items-center gap-2 border-t p-3">
          <div id={`${id}-ask`} role="status" className="me-auto text-sm">
            {t.discardAsk}
          </div>
          <Button type="button" variant="outline" onClick={onKeep}>
            {t.keep}
          </Button>
          <Button type="button" variant="destructive" onClick={onDiscard}>
            {t.discard}
          </Button>
        </div>
      ) : (
        // Without separate keys, React turns "Keep writing" into the submit button mid-click.
        <div key="actions" className="flex items-center justify-end gap-2 border-t p-3">
          <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
            {t.cancel}
          </Button>
          {/* Not disabled while sending, so it keeps focus; the parent sends once. */}
          <Button type="submit" aria-disabled={busy}>
            {busy ? t.sending : t.send}
          </Button>
        </div>
      )}
    </form>
  )
}
