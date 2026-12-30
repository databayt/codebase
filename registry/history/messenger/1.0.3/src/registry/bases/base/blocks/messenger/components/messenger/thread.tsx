"use client"

import * as React from "react"
import { ArrowDown, Paperclip, Reply, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { MessengerStrings } from "./dictionary"
import { fileHref, linkParts, settle, type formatter, type Row } from "./logic"
import type { Conversation, Result } from "./types"
import type { Messenger } from "./use-messenger"
import { useKeepFocus } from "./use-keep-focus"
import { useThreadScroll } from "./use-thread-scroll"

const subscribe = (notify: () => void) => {
  document.addEventListener("visibilitychange", notify)
  return () => document.removeEventListener("visibilitychange", notify)
}

/** Sends one read mark per newest message, and only while it can be seen. */
function useReadMark(
  conversationId: string,
  messageId: string | undefined,
  onScreen: boolean,
  markRead?: (conversationId: string, messageId: string) => Promise<Result>
) {
  const visible = React.useSyncExternalStore(
    subscribe,
    () => document.visibilityState === "visible",
    () => false
  )
  const marked = React.useRef(new Map<string, string>())
  React.useEffect(() => {
    if (!markRead || !messageId || !onScreen || !visible) return
    const sent = marked.current
    if (sent.get(conversationId) === messageId) return
    sent.set(conversationId, messageId)
    void settle(() => markRead(conversationId, messageId)).then((result) => {
      // Forgotten on failure, so the next look at the thread tries again.
      if (!result.ok && sent.get(conversationId) === messageId) sent.delete(conversationId)
    })
  }, [conversationId, messageId, onScreen, visible, markRead])
}

function Body({ text }: { text: string }) {
  return (
    <div dir="auto" className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
      {linkParts(text).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            {part.text}
          </a>
        ) : (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        )
      )}
    </div>
  )
}

export type ThreadProps = {
  conversation: Conversation
  rows: Row[]
  me: string
  t: MessengerStrings
  format: ReturnType<typeof formatter>
  state: Messenger
  canDelete: boolean
  loadOlder?: (conversationId: string, beforeId: string) => Promise<Result>
  markRead?: (conversationId: string, messageId: string) => Promise<Result>
  /** Moves focus to the message box. */
  compose: () => void
}

export function Thread({
  conversation,
  rows,
  me,
  t,
  format,
  state,
  canDelete,
  loadOlder,
  markRead,
  compose,
}: ThreadProps) {
  const { id } = conversation
  const { box, end, onScreen, onScroll, toBottom, unseen: below } = useThreadScroll(id, rows)
  const [confirming, setConfirming] = React.useState<string | null>(null)
  const [older, setOlder] = React.useState<Record<string, "busy" | "failed">>({})
  const loading = React.useRef(new Set<string>())
  useKeepFocus(older[id] === "busy" || Object.values(state.deleting).includes("busy"), box)

  const incoming = rows.filter((r) => r.senderId !== me && !r.deleted)
  const newest = incoming[incoming.length - 1]
  useReadMark(id, newest?.id, onScreen, markRead)

  const first = rows.find((r) => !r.pending)
  const unseen = below.filter((r) => r.senderId !== me).length
  async function fetchOlder() {
    if (!loadOlder || !first || loading.current.has(id)) return
    loading.current.add(id)
    setOlder((all) => ({ ...all, [id]: "busy" }))
    const result = await settle(() => loadOlder(id, first.id))
    loading.current.delete(id)
    setOlder((all) => {
      const next = { ...all }
      if (result.ok) delete next[id]
      else next[id] = "failed"
      return next
    })
  }

  async function confirm(messageId: string) {
    const done = await state.destroy(id, messageId)
    // A refusal leaves the question open, with the reason in it.
    if (!done) return
    setConfirming((open) => (open === messageId ? null : open))
    compose()
  }

  const nameOf = (row: Row) => (row.senderId === me ? t.you : (row.senderName ?? conversation.title))

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={box}
        role="region"
        aria-label={conversation.title}
        tabIndex={0}
        onScroll={() => {
          onScroll()
          if ((box.current?.scrollTop ?? 99) < 40 && older[id] !== "failed") {
            if (conversation.hasOlder) void fetchOlder()
          }
        }}
        className="h-full overflow-y-auto px-3 py-2 outline-none [overflow-anchor:none] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {conversation.hasOlder && loadOlder && (
          <div className="flex flex-col items-center gap-1 pb-2">
            {older[id] === "failed" && (
              <div role="alert" className="text-xs text-destructive">
                {t.olderFailed}
              </div>
            )}
            <Button variant="ghost" size="sm" disabled={older[id] === "busy"} onClick={fetchOlder}>
              {older[id] === "busy" ? t.loadingOlder : older[id] ? t.retry : t.older}
            </Button>
          </div>
        )}
        {!rows.length && (
          <div className="py-10 text-center text-sm text-muted-foreground">{t.noMessages}</div>
        )}
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {rows.map((row, i) => {
            const mine = row.senderId === me
            const gone = row.deleted || state.deleted.has(row.id)
            const newDay = i === 0 || format.key(rows[i - 1].sentAt) !== format.key(row.sentAt)
            const quoted = row.replyTo ? rows.find((r) => r.id === row.replyTo) : undefined
            const quoteGone = quoted && (quoted.deleted || state.deleted.has(quoted.id))
            const removal = state.deleting[row.id]
            return (
              <li key={row.key} data-key={row.key} data-id={row.id} className="m-0">
                {newDay && (
                  <div className="my-2 flex items-center gap-2 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                    {format.day(row.sentAt)}
                  </div>
                )}
                <div className={cn("flex flex-col gap-0.5", mine ? "items-end" : "items-start")}>
                  {!mine && conversation.group && (
                    <div className="px-1 text-xs font-medium text-muted-foreground">{nameOf(row)}</div>
                  )}
                  <div
                    className={cn(
                      "max-w-[85%] min-w-0 rounded-2xl px-3 py-2 text-sm",
                      mine ? "rounded-ee-sm bg-primary text-primary-foreground" : "rounded-es-sm bg-muted",
                      gone && "border bg-transparent text-muted-foreground italic"
                    )}
                  >
                    {!mine && !conversation.group && <span className="sr-only">{nameOf(row)}: </span>}
                    {mine && <span className="sr-only">{t.you}: </span>}
                    {gone ? (
                      t.deleted
                    ) : (
                      <>
                        {row.replyTo && (
                          <div className="mb-1 border-s-2 border-current ps-2 text-xs opacity-80">
                            {quoted && !quoteGone && <div className="font-medium">{nameOf(quoted)}</div>}
                            <div dir="auto" className="line-clamp-2 [overflow-wrap:anywhere]">
                              {quoteGone ? t.deleted : quoted ? quoted.text || quoted.attachments?.[0]?.name : t.earlier}
                            </div>
                          </div>
                        )}
                        {row.text && <Body text={row.text} />}
                        {row.attachments?.map((file) => {
                          const href = file.url ? fileHref(file.url) : null
                          const inner = (
                            <>
                              <Paperclip className="size-3.5 shrink-0" aria-hidden />
                              <span className="truncate">{file.name}</span>
                            </>
                          )
                          return href ? (
                            <a
                              key={file.id}
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 flex items-center gap-1.5 underline underline-offset-2"
                            >
                              {inner}
                            </a>
                          ) : (
                            <div key={file.id} className="mt-1 flex items-center gap-1.5">
                              {inner}
                            </div>
                          )
                        })}
                      </>
                    )}
                  </div>
                  <div className="flex min-h-7 flex-wrap items-center gap-x-1 px-1 text-xs text-muted-foreground">
                    <time dateTime={row.sentAt}>{format.time(row.sentAt)}</time>
                    {row.pending ? (
                      row.pending.state === "failed" ? (
                        <>
                          <span role="alert" className="text-destructive">
                            {row.pending.error ?? t.failed}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              state.retry(row.pending!)
                              compose()
                            }}
                          >
                            {t.retry}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              state.discard(row.key)
                              compose()
                            }}
                          >
                            {t.discard}
                          </Button>
                        </>
                      ) : (
                        <span role="status">{row.pending.state === "sending" ? t.sending : t.sent}</span>
                      )
                    ) : gone ? null : confirming === row.id ? (
                      <>
                        <span role="alert" className={cn(removal === "failed" && "text-destructive")}>
                          {removal === "failed" ? t.deleteFailed : t.confirmDelete}
                        </span>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={removal === "busy"}
                          onClick={() => void confirm(row.id)}
                        >
                          {removal === "busy" ? t.deleting : t.delete}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          autoFocus
                          onClick={() => {
                            setConfirming(null)
                            compose()
                          }}
                        >
                          {t.keep}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t.reply}
                          onClick={() => {
                            state.setReply(id, row.id)
                            compose()
                          }}
                        >
                          <Reply className="rtl:-scale-x-100" />
                        </Button>
                        {mine && canDelete && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t.delete}
                            onClick={() => setConfirming(row.id)}
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
        <div ref={end} className="h-px" />
      </div>
      <div role="status" className="sr-only">
        {newest ? `${nameOf(newest)}: ${newest.text.slice(0, 200)}` : ""}
      </div>
      {unseen > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
          <Button
            size="sm"
            className="pointer-events-auto shadow-md"
            onClick={() => {
              toBottom()
              compose()
            }}
          >
            <ArrowDown /> {t.newMessages.replace("{n}", String(unseen))}
          </Button>
        </div>
      )}
    </div>
  )
}
