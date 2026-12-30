"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Bell } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

import {
  NOTIFICATION_CENTER_DICTIONARY,
  type NotificationCenterLang,
  type NotificationCenterStrings,
} from "./dictionary"
import { Panel } from "./panel"
import { PreferencesView } from "./preferences"
import type { NotificationActions, NotificationItem } from "./types"
import { useNotifications } from "./use-notifications"
import { usePreferences } from "./use-preferences"

export type NotificationCenterProps = NotificationActions & {
  /** An action link was followed. Call `event.preventDefault()` to route it yourself. */
  onAction?: (item: NotificationItem, event: React.MouseEvent) => void
  /** IANA name for days and times. Defaults to the device's zone. */
  timeZone?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: NotificationCenterLang
  strings?: Partial<NotificationCenterStrings>
  className?: string
}

export function NotificationCenter({
  onAction,
  timeZone,
  lang,
  strings,
  className,
  ...actions
}: NotificationCenterProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...NOTIFICATION_CENTER_DICTIONARY[locale], ...strings }
  const dir = locale === "ar" ? "rtl" : "ltr"
  const list = useNotifications(actions)
  const prefs = usePreferences(actions)
  const [open, setOpen] = React.useState(false)
  const [settings, setSettings] = React.useState(false)
  const canSet = Boolean(actions.loadPreferences && actions.savePreference)
  const label = list.unread ? t.bellUnread.replace("{count}", String(list.unread)) : t.bell

  return (
    <div dir={dir} data-slot="notification-center" className={cn("inline-flex", className)}>
      <Popover
        open={open}
        onOpenChange={(next: boolean) => {
          setOpen(next)
          if (next) {
            setSettings(false)
            void list.refresh()
          }
        }}
      >
        <PopoverTrigger
          aria-label={label}
          className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative size-11")}
        >
          <Bell aria-hidden className="size-5" />
          {list.unread > 0 && (
            <span
              aria-hidden
              className="absolute end-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground tabular-nums"
            >
              {list.unread > 99 ? "99+" : list.unread}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent align="end" aria-label={t.title} className="w-[min(24rem,calc(100vw-1rem))] gap-0 p-0">
          <div dir={dir} data-slot="notification-center-panel" className="min-w-0 text-start text-sm">
            {settings ? (
              <PreferencesView t={t} prefs={prefs} onBack={() => setSettings(false)} />
            ) : (
              <Panel
                t={t}
                locale={locale}
                timeZone={timeZone}
                list={list}
                canMark={Boolean(actions.markRead)}
                canMarkAll={Boolean(actions.markAllRead)}
                onAction={onAction}
                onSettings={
                  canSet
                    ? () => {
                        setSettings(true)
                        void prefs.load()
                      }
                    : undefined
                }
              />
            )}
          </div>
        </PopoverContent>
      </Popover>
      <div role="status" className="sr-only">
        {list.risen ? t.arrived.replace("{count}", String(list.risen)) : ""}
      </div>
    </div>
  )
}
