"use client"

import * as React from "react"
import { ArrowDown, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { ChatbotStrings } from "./dictionary"
import { RichText } from "./rich-text"
import type { ChatMessage } from "./use-chat"

/** This close to the end still counts as reading the newest text. */
const NEAR_PX = 40

// Memoised, so a stream does not re-read every earlier answer.
const Message = React.memo(function Message({
  message,
  t,
  thinking,
}: {
  message: ChatMessage
  t: ChatbotStrings
  thinking: boolean
}) {
  const user = message.role === "user"
  return (
    <li
      data-role={message.role}
      className={cn("m-0 flex min-w-0 flex-col gap-1", user ? "items-end" : "items-start")}
    >
      <span className="sr-only">{user ? t.you : t.title}</span>
      {(message.content || thinking) && (
        <div
          className={cn(
            "max-w-[88%] min-w-0 rounded-2xl px-3 py-2 text-sm",
            user ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
          )}
        >
          {user ? (
            <div dir="auto" className="wrap-anywhere">
              {message.content.split("\n").map((line, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <br />}
                  {line}
                </React.Fragment>
              ))}
            </div>
          ) : message.content ? (
            <RichText text={message.content} />
          ) : (
            <span className="text-muted-foreground motion-safe:animate-pulse">{t.thinking}</span>
          )}
        </div>
      )}
      {message.status && (
        <div
          className={cn(
            "text-xs",
            message.status === "failed" ? "text-destructive" : "text-muted-foreground"
          )}
          role={message.status === "failed" ? "alert" : undefined}
        >
          {message.status === "failed" ? t.failed : t.stopped}
        </div>
      )}
    </li>
  )
})

type Props = {
  messages: ChatMessage[]
  busy: boolean
  t: ChatbotStrings
  /** Set to true to jump to the end on the next change. */
  pinnedRef: React.RefObject<boolean>
  empty: React.ReactNode
  onRetry: () => void
}

export function MessageList({ messages, busy, t, pinnedRef, empty, onRetry }: Props) {
  const box = React.useRef<HTMLDivElement>(null)
  const [away, setAway] = React.useState(false)
  const last = messages.at(-1)

  const top = React.useRef(0)

  // Follows new text only while the reader is already at the end.
  React.useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    // The reader may have scrolled up before the scroll event has been delivered.
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight
    if (el.scrollTop < top.current && gap >= NEAR_PX) pinnedRef.current = false
    if (pinnedRef.current) el.scrollTop = el.scrollHeight
    top.current = el.scrollTop
  }, [messages, busy, pinnedRef])

  function onScroll() {
    const el = box.current!
    top.current = el.scrollTop
    pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_PX
    setAway(!pinnedRef.current)
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={box}
        data-slot="chatbot-messages"
        role="region"
        aria-label={t.conversation}
        tabIndex={0}
        onScroll={onScroll}
        className="h-full overflow-y-auto overscroll-contain p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {!messages.length && empty}
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {messages.map((message) => (
            <Message
              key={message.id}
              message={message}
              t={t}
              thinking={busy && message === last && message.role === "assistant"}
            />
          ))}
        </ul>
        {!busy && last && (
          <Button type="button" variant="ghost" className="mt-1 h-11 text-xs" onClick={onRetry}>
            <RotateCcw aria-hidden />
            {t.retry}
          </Button>
        )}
      </div>
      {away && !!messages.length && (
        <Button
          type="button"
          variant="outline"
          aria-label={t.latest}
          className="absolute inset-x-0 bottom-2 mx-auto size-11 rounded-full bg-background shadow-md"
          onClick={() => {
            const el = box.current!
            pinnedRef.current = true
            el.scrollTop = el.scrollHeight
            setAway(false)
            el.focus()
          }}
        >
          <ArrowDown aria-hidden />
        </Button>
      )}
    </div>
  )
}
