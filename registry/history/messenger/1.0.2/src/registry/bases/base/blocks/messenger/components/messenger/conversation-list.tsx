"use client"

import * as React from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { MessengerStrings } from "./dictionary"
import { fold, type formatter } from "./logic"
import type { Conversation } from "./types"
import type { Messenger } from "./use-messenger"

export function ConversationList({
  conversations,
  active,
  state,
  t,
  format,
  onPick,
}: {
  conversations: Conversation[]
  active: string | null
  state: Messenger
  t: MessengerStrings
  format: ReturnType<typeof formatter>
  onPick: (id: string) => void
}) {
  const [query, setQuery] = React.useState("")
  const needle = fold(query.trim())
  const shown = needle
    ? conversations.filter((c) => fold(`${c.title} ${c.preview ?? ""}`).includes(needle))
    : conversations

  return (
    <nav aria-label={t.conversations} className="flex min-h-0 flex-1 flex-col">
      <div className="border-b p-2">
        <Input
          type="search"
          value={query}
          aria-label={t.search}
          placeholder={t.search}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {!shown.length && (
        <div role="status" className="p-4 text-sm text-muted-foreground">
          {needle ? t.noMatch : t.empty}
        </div>
      )}
      <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-1">
        {shown.map((c) => {
          const draft = state.draftOf(c.id).text.trim()
          const current = c.id === active
          return (
            <li key={c.id} className="m-0">
              <button
                type="button"
                data-conversation={c.id}
                aria-current={current || undefined}
                onClick={() => onPick(c.id)}
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  current ? "bg-muted" : "hover:bg-muted/50"
                )}
              >
                <span className="flex w-full items-baseline gap-2">
                  <span className={cn("min-w-0 flex-1 truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>
                    {c.title}
                    {c.group && <span className="sr-only">, {t.group}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{format.short(c.lastAt)}</span>
                </span>
                <span className="flex w-full items-center gap-2">
                  <span dir="auto" className="min-w-0 flex-1 truncate text-start text-xs text-muted-foreground">
                    {draft ? (
                      <>
                        <span className="font-medium text-destructive">{t.draft}</span> {draft}
                      </>
                    ) : (
                      c.preview
                    )}
                  </span>
                  {!!c.unread && (
                    <span className="shrink-0 rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums">
                      <span aria-hidden>{c.unread > 99 ? "99+" : c.unread}</span>
                      <span className="sr-only">{t.unread.replace("{n}", String(c.unread))}</span>
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
