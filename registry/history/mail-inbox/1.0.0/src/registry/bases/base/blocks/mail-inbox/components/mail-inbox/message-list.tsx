import type * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { MailInboxStrings } from "./dictionary"
import type { MailSummary } from "./mail"

/** The rows of one folder or search. Up and Down move between them. */
export function MessageList({
  t,
  messages,
  openId,
  sent,
  format,
  more,
  onOpen,
  onMore,
}: {
  t: MailInboxStrings
  messages: MailSummary[]
  openId: string | null
  /** The user wrote these, so a row shows who they went to. */
  sent: (message: MailSummary) => boolean
  format: (date: string) => string
  /** Null on the last page; otherwise "idle", "loading" or what went wrong. */
  more: string | true | null
  onOpen: (id: string) => void
  onMore: () => void
}) {
  function onKeyDown(event: React.KeyboardEvent<HTMLUListElement>) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
    if (!step) return
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-row]")]
    const next = rows[rows.indexOf(document.activeElement as HTMLElement) + step]
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <ul aria-label={t.messages} onKeyDown={onKeyDown} className="m-0 list-none p-0">
        {messages.map((m) => {
          const who = sent(m)
            ? `${t.to}: ${m.to.map((a) => a.name || a.email).join(", ")}`
            : m.from.name || m.from.email
          return (
            <li key={m.id} className="m-0 border-b">
              <button
                type="button"
                data-row={m.id}
                aria-current={openId === m.id ? "true" : undefined}
                onClick={() => onOpen(m.id)}
                className={cn(
                  "flex w-full items-start gap-2 px-3 py-2.5 text-start outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  openId === m.id && "bg-muted"
                )}
              >
                <span
                  aria-hidden
                  className={cn("mt-1.5 size-2 shrink-0 rounded-full", m.unread && "bg-primary")}
                />
                {m.unread && <span className="sr-only">{t.unread}. </span>}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <bdi className={cn("me-auto truncate text-sm", m.unread && "font-semibold")}>
                      {who}
                    </bdi>
                    <span className="shrink-0 text-xs text-muted-foreground">{format(m.date)}</span>
                  </span>
                  <span dir="auto" className={cn("block truncate text-sm", m.unread && "font-medium")}>
                    {m.subject || t.noSubject}
                  </span>
                  <span dir="auto" className="block truncate text-xs text-muted-foreground">
                    {m.snippet}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {more !== null && (
        <div className="flex flex-col items-center gap-1 p-3">
          {more !== "idle" && more !== "loading" && (
            <div role="alert" className="text-xs text-destructive">
              {more === true ? t.listFailed : more}
            </div>
          )}
          <Button type="button" variant="outline" size="sm" aria-disabled={more === "loading"} onClick={onMore}>
            {more === "loading" ? t.loading : more === "idle" ? t.loadMore : t.retry}
          </Button>
        </div>
      )}
    </div>
  )
}
