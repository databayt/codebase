"use client"

import * as React from "react"
import { Check, Loader2, Settings } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { NotificationCenterStrings } from "./dictionary"
import { dayBefore, dayKey, safeHref, time } from "./logic"
import type { NotificationItem } from "./types"
import type { NotificationList } from "./use-notifications"

type PanelProps = {
  t: NotificationCenterStrings
  locale: string
  timeZone?: string
  list: NotificationList
  canMark: boolean
  canMarkAll: boolean
  onSettings?: () => void
  onAction?: (item: NotificationItem, event: React.MouseEvent) => void
}

export function Panel({
  t,
  locale,
  timeZone,
  list,
  canMark,
  canMarkAll,
  onSettings,
  onAction,
}: PanelProps) {
  const heading = React.useRef<HTMLDivElement>(null)
  const format = (options: Intl.DateTimeFormatOptions, at: number) =>
    new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, { timeZone, ...options }).format(at)

  const today = list.now ? dayKey(list.now, timeZone) : ""
  const days: { key: string; label: string; items: NotificationItem[] }[] = []
  for (const item of list.items) {
    const key = dayKey(time(item), timeZone)
    let day = days.at(-1)
    if (day?.key !== key) {
      const label =
        key === today
          ? t.today
          : today && key === dayBefore(today)
            ? t.yesterday
            : format({ weekday: "long", month: "long", day: "numeric" }, time(item))
      days.push((day = { key, label, items: [] }))
    }
    day.items.push(item)
  }

  return (
    <div className="flex max-h-[min(30rem,70dvh)] flex-col">
      <div className="flex flex-col gap-2 border-b p-3">
        <div className="flex items-center gap-2">
          <div ref={heading} tabIndex={-1} className="me-auto rounded-sm font-semibold outline-none">
            {t.title}
          </div>
          {onSettings && (
            <Button type="button" variant="ghost" size="icon" aria-label={t.settings} onClick={onSettings}>
              <Settings aria-hidden />
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {(["all", "unread"] as const).map((filter) => (
            <Button
              key={filter}
              type="button"
              size="sm"
              variant={list.filter === filter ? "secondary" : "ghost"}
              aria-pressed={list.filter === filter}
              onClick={() => list.show(filter)}
              className="h-9"
            >
              {t[filter]}
            </Button>
          ))}
          {canMarkAll && (
            <Button
              type="button"
              variant="link"
              size="sm"
              aria-disabled={!list.unread || list.writing.all}
              onClick={() => {
                if (!list.unread) return
                void list.markAll()
              }}
              className="ms-auto h-9 px-1 aria-disabled:text-muted-foreground aria-disabled:no-underline"
            >
              {t.markAll}
            </Button>
          )}
        </div>
      </div>

      <div className="min-h-32 overflow-y-auto overscroll-contain">
        {list.error && (
          <div role="alert" className="flex flex-col items-center gap-2 p-4 text-center text-destructive">
            {list.error === true ? t.loadFailed : list.error}
            <Button type="button" variant="outline" size="sm" onClick={() => void list.refresh()}>
              {t.retry}
            </Button>
          </div>
        )}
        {!list.loaded ? (
          <div role="status" className="flex items-center justify-center gap-2 p-8 text-muted-foreground">
            <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" />
            {t.loading}
          </div>
        ) : (
          !list.error &&
          !list.items.length && (
            <div role="status" className="p-8 text-center text-muted-foreground">
              {list.filter === "unread" ? t.emptyUnread : t.empty}
            </div>
          )
        )}
        {days.map((day) => (
          <section key={day.key} aria-label={day.label}>
            <div className="sticky top-0 bg-popover px-3 py-1.5 text-xs font-medium text-muted-foreground">
              {day.label}
            </div>
            <ul className="m-0 list-none p-0">
              {day.items.map((item) => {
                const href = safeHref(item.href)
                return (
                  <li key={item.id} className={cn("m-0 flex gap-2 border-b p-3", !item.read && "bg-muted/50")}>
                    <span
                      aria-hidden
                      className={cn("mt-1.5 size-2 shrink-0 rounded-full", !item.read && "bg-primary")}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
                      {!item.read && <span className="sr-only">{t.isNew}</span>}
                      <div className={cn(!item.read && "font-medium")}>
                        <bdi>{item.title}</bdi>
                      </div>
                      {item.body && (
                        <div className="text-muted-foreground">
                          <bdi>{item.body}</bdi>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3">
                        <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
                          {format({ hour: "numeric", minute: "2-digit" }, time(item))}
                        </time>
                        {href && (
                          <a
                            href={href}
                            rel="noreferrer"
                            onClick={(event) => {
                              if (canMark) void list.markRead(item.id)
                              onAction?.(item, event)
                            }}
                            className={cn(buttonVariants({ variant: "link", size: "sm" }), "h-9 px-0")}
                          >
                            {item.actionLabel || t.open}
                          </a>
                        )}
                      </div>
                    </div>
                    {canMark && !item.read && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t.markOne.replace("{title}", item.title)}
                        aria-disabled={list.writing.all || list.writing.ids.includes(item.id)}
                        onClick={() => {
                          // The button goes away with the mark: keep the focus in the panel.
                          heading.current?.focus()
                          void list.markRead(item.id)
                        }}
                      >
                        <Check aria-hidden />
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        {list.cursor !== undefined && (
          <div className="p-2">
            <Button
              type="button"
              variant="ghost"
              aria-disabled={list.loadingMore}
              onClick={() => void list.loadMore()}
              className="h-10 w-full"
            >
              {list.loadingMore && <Loader2 aria-hidden className="motion-safe:animate-spin" />}
              {list.loadingMore ? t.loading : t.more}
            </Button>
          </div>
        )}
      </div>
      {list.failure && (
        <div role="alert" className="border-t p-3 text-destructive">
          {list.failure === true ? t.markFailed : list.failure}
        </div>
      )}
    </div>
  )
}
