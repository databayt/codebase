import * as React from "react"
import { Forward, Reply, ReplyAll } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { MailInboxStrings } from "./dictionary"
import { linkParts, type MailAddress, type MailMessage } from "./mail"

const person = (a: MailAddress) => (a.name ? `${a.name} <${a.email}>` : a.email)

/** One message as plain text. Nothing in it is ever treated as markup. */
export function MessageReader({
  t,
  message,
  date,
  headingRef,
  onReply,
  onForward,
}: {
  t: MailInboxStrings
  message: MailMessage
  date: string
  headingRef: React.Ref<HTMLDivElement>
  onReply?: (all: boolean) => void
  onForward?: () => void
}) {
  const parts = React.useMemo(() => linkParts(message.body), [message.body])
  const others = message.to.length + (message.cc?.length ?? 0)
  const row = (label: string, list: MailAddress[] | undefined) =>
    list?.length ? (
      <div className="break-words">
        {label}: <bdi>{list.map(person).join(", ")}</bdi>
      </div>
    ) : null

  return (
    <div role="article" className="min-h-0 flex-1 overflow-y-auto p-4">
      <div
        ref={headingRef}
        tabIndex={-1}
        role="heading"
        aria-level={2}
        dir="auto"
        className="rounded-md text-lg font-semibold break-words outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {message.subject || t.noSubject}
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        {row(t.from, [message.from])}
        {row(t.to, message.to)}
        {row(t.cc, message.cc)}
        <div>{date}</div>
      </div>
      {onReply && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onReply(false)}>
            <Reply className="rtl:-scale-x-100" aria-hidden />
            {t.reply}
          </Button>
          {others > 1 && (
            <Button type="button" variant="outline" size="sm" onClick={() => onReply(true)}>
              <ReplyAll className="rtl:-scale-x-100" aria-hidden />
              {t.replyAll}
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={onForward}>
            <Forward className="rtl:-scale-x-100" aria-hidden />
            {t.forward}
          </Button>
        </div>
      )}
      <div dir="auto" className="mt-4 border-t pt-4 text-start text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
        {parts.map((part, i) =>
          part.href ? (
            <a
              key={i}
              href={part.href}
              title={part.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              dir="ltr"
              className="text-primary underline underline-offset-2"
            >
              {part.text}
            </a>
          ) : (
            <React.Fragment key={i}>{part.text}</React.Fragment>
          )
        )}
      </div>
    </div>
  )
}
