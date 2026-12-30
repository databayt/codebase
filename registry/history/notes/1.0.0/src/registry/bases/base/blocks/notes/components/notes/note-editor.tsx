"use client"

import * as React from "react"
import { Check, CircleAlert, Loader2, Pin, PinOff, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import type { NotesStrings } from "./dictionary"
import type { NoteDoc } from "./saver"

/** The open note: status, pin, delete, a conflict when there is one, and the text. */
export function NoteEditor({
  t,
  doc,
  readOnly,
  pinned,
  busy,
  textRef,
  onChange,
  onBlur,
  onRetry,
  onKeepMine,
  onTakeTheirs,
  onPin,
  onDelete,
}: {
  t: NotesStrings
  doc: NoteDoc
  readOnly: boolean
  pinned: boolean
  busy: boolean
  textRef: React.Ref<HTMLTextAreaElement>
  onChange: (body: string) => void
  onBlur: () => void
  onRetry: () => void
  onKeepMine: () => void
  onTakeTheirs: () => void
  onPin?: () => void
  onDelete?: () => void
}) {
  const [asking, setAsking] = React.useState(false)
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const wasAsking = React.useRef(false)

  // The safe answer takes focus; closing the question gives it back.
  React.useEffect(() => {
    if (asking) root.current?.querySelector<HTMLElement>("[data-keep]")?.focus()
    else if (wasAsking.current) root.current?.querySelector<HTMLElement>("[data-delete]")?.focus()
    wasAsking.current = asking
  }, [asking])

  const status = doc.status
  return (
    <div ref={root} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1">
        <div role="status" className="me-auto flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
          {status === "saving" ? (
            <>
              <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
              {t.saving}
            </>
          ) : status === "saved" ? (
            <>
              <Check className="size-3.5" aria-hidden />
              {t.saved}
            </>
          ) : status === "waiting" || status === "failed" || status === "conflict" ? (
            t.unsaved
          ) : (
            readOnly && t.readOnly
          )}
        </div>
        {onPin && (
          <Button type="button" variant="ghost" size="icon" aria-pressed={pinned} aria-label={pinned ? t.unpin : t.pin} onClick={onPin}>
            {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
          </Button>
        )}
        {onDelete && !readOnly && (
          <Button type="button" variant="ghost" size="icon" data-delete aria-label={t.remove} aria-expanded={asking} onClick={() => setAsking(true)}>
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>

      {asking && (
        <div role="group" aria-labelledby={`${id}-ask`} className="flex flex-wrap items-center gap-2 border-b bg-muted/40 p-2">
          <div id={`${id}-ask`} role="status" className="me-auto px-1 text-sm">
            {t.removeAsk}
          </div>
          <Button type="button" variant="outline" size="sm" data-keep onClick={() => setAsking(false)}>
            {t.keep}
          </Button>
          <Button type="button" variant="destructive" size="sm" aria-disabled={busy} onClick={onDelete}>
            {t.removeYes}
          </Button>
        </div>
      )}

      {status === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-2 border-b p-2 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          <span className="me-auto min-w-0 break-words">{doc.error ?? t.saveFailed}</span>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {t.retry}
          </Button>
        </div>
      )}

      {status === "conflict" && doc.conflict && (
        <div role="alert" className="grid gap-2 border-b bg-muted/40 p-3 text-sm">
          <div className="font-medium">{t.conflictTitle}</div>
          <div className="text-muted-foreground">{t.conflictText}</div>
          <div
            role="region"
            aria-label={t.theirs}
            tabIndex={0}
            dir="auto"
            className="max-h-32 overflow-auto rounded-md border bg-card p-2 whitespace-pre-wrap [overflow-wrap:anywhere] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {doc.conflict.body}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onTakeTheirs}>
              {t.takeTheirs}
            </Button>
            <Button type="button" size="sm" onClick={onKeepMine}>
              {t.keepMine}
            </Button>
          </div>
        </div>
      )}

      <Textarea
        ref={textRef}
        aria-label={t.editor}
        placeholder={t.placeholder}
        dir="auto"
        value={doc.draft}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className="min-h-32 flex-1 resize-none field-sizing-fixed rounded-none border-0 bg-transparent p-4 leading-7 shadow-none focus-visible:ring-inset dark:bg-transparent"
      />
    </div>
  )
}
