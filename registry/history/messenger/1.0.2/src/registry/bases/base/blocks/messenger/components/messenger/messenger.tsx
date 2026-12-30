"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Composer } from "./composer"
import { ConversationList } from "./conversation-list"
import { MESSENGER_DICTIONARY, type MessengerLang, type MessengerStrings } from "./dictionary"
import { formatter, threadRows } from "./logic"
import { Thread } from "./thread"
import type { Conversation, Result } from "./types"
import { useMessenger, type UseMessengerOptions } from "./use-messenger"

export type MessengerProps = UseMessengerOptions & {
  /** Your user's id, as it appears in `senderId`. */
  me: string
  conversations: Conversation[]
  /** Controls the open conversation, for example from the address. */
  conversationId?: string | null
  defaultConversationId?: string
  onConversationChange?: (id: string | null) => void
  /** Add the older messages to `messages`, then answer. */
  loadOlder?: (conversationId: string, beforeId: string) => Promise<Result>
  markRead?: (conversationId: string, messageId: string) => Promise<Result>
  /** IANA name. Days and times are written in it. */
  timeZone?: string
  lang?: MessengerLang
  strings?: Partial<MessengerStrings>
  className?: string
}

export function Messenger({
  me,
  conversations,
  conversationId,
  defaultConversationId,
  onConversationChange,
  loadOlder,
  markRead,
  timeZone = "UTC",
  lang,
  strings,
  className,
  ...options
}: MessengerProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...MESSENGER_DICTIONARY[locale], ...strings }
  const format = React.useMemo(() => formatter(locale, timeZone), [locale, timeZone])
  const state = useMessenger(options)

  const [own, setOwn] = React.useState<string | null>(defaultConversationId ?? null)
  const openId = conversationId !== undefined ? conversationId : own
  const conversation = conversations.find((c) => c.id === openId)

  const root = React.useRef<HTMLDivElement>(null)
  const input = React.useRef<HTMLTextAreaElement>(null)
  const title = React.useRef<HTMLDivElement>(null)
  // Focus follows a choice the reader made, never the first paint.
  const move = React.useRef<{ to: string | null; from: string | null } | null>(null)

  function open(id: string | null) {
    move.current = { to: id, from: openId }
    setOwn(id)
    onConversationChange?.(id)
  }

  React.useEffect(() => {
    const wanted = move.current
    if (!wanted || wanted.to !== openId) return
    move.current = null
    if (openId) {
      const phone = !root.current?.querySelector("[data-pane=list]")?.getClientRects().length
      if (phone) title.current?.focus()
      return
    }
    root.current
      ?.querySelector<HTMLElement>(`[data-conversation="${CSS.escape(wanted.from ?? "")}"]`)
      ?.focus()
  }, [openId])

  const rows = conversation
    ? threadRows(options.messages, state.outbox, conversation.id, me)
    : []
  const replyTo = conversation && state.draftOf(conversation.id).replyTo
  const reply = rows.find((r) => r.id === replyTo && !r.deleted && !state.deleted.has(r.id))

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="messenger"
      role="group"
      aria-label={t.label}
      className={cn(
        "flex h-[36rem] max-h-[85dvh] w-full overflow-hidden rounded-xl border bg-card text-start text-card-foreground",
        className
      )}
    >
      <div
        data-pane="list"
        className={cn("w-full min-w-0 flex-col md:flex md:w-72 md:shrink-0 md:border-e", conversation ? "hidden" : "flex")}
      >
        <ConversationList
          conversations={conversations}
          active={openId}
          state={state}
          t={t}
          format={format}
          onPick={open}
        />
      </div>
      <div className={cn("min-w-0 flex-1 flex-col md:flex", conversation ? "flex" : "hidden")}>
        {conversation ? (
          <>
            <div className="flex items-center gap-2 border-b px-2 py-2">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label={t.back}
                onClick={() => open(null)}
              >
                <ArrowLeft className="rtl:rotate-180" />
              </Button>
              <div ref={title} tabIndex={-1} role="heading" aria-level={2} className="min-w-0 flex-1 truncate px-1 py-1 text-sm font-semibold outline-none">
                {conversation.title}
              </div>
              {conversation.group && <span className="pe-2 text-xs text-muted-foreground">{t.group}</span>}
            </div>
            <Thread
              conversation={conversation}
              rows={rows}
              me={me}
              t={t}
              format={format}
              state={state}
              canDelete={!!options.remove}
              loadOlder={loadOlder}
              markRead={markRead}
              compose={() => input.current?.focus()}
            />
            <Composer
              conversationId={conversation.id}
              state={state}
              t={t}
              reply={reply}
              replyName={reply && (reply.senderId === me ? t.you : (reply.senderName ?? conversation.title))}
              canAttach={!!options.upload}
              input={input}
            />
          </>
        ) : (
          <div className="m-auto p-6 text-center text-sm text-muted-foreground">{t.choose}</div>
        )}
      </div>
    </div>
  )
}
