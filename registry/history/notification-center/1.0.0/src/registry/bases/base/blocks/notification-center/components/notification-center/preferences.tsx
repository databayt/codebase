"use client"

import * as React from "react"
import { ArrowLeft, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"

import type { NotificationCenterStrings } from "./dictionary"
import type { Preferences } from "./use-preferences"

export function PreferencesView({
  t,
  prefs,
  onBack,
}: {
  t: NotificationCenterStrings
  prefs: Preferences
  onBack: () => void
}) {
  const back = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => back.current?.focus(), [])
  const { data, error } = prefs

  return (
    <div className="flex max-h-[min(30rem,70dvh)] flex-col">
      <div className="flex items-center gap-2 border-b p-3">
        <Button ref={back} type="button" variant="ghost" size="icon" aria-label={t.back} onClick={onBack}>
          <ArrowLeft aria-hidden className="rtl:rotate-180" />
        </Button>
        <div className="font-semibold">{t.settings}</div>
      </div>
      <div className="min-h-32 overflow-y-auto overscroll-contain p-3">
        <div className="text-muted-foreground">{t.prefsHint}</div>
        {!data && !error && (
          <div role="status" className="flex items-center justify-center gap-2 p-6 text-muted-foreground">
            <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" />
            {t.loading}
          </div>
        )}
        {data?.kinds.map((kind) => (
          <div key={kind.id} role="group" aria-label={kind.label} className="border-b py-3 last:border-0">
            <div className="font-medium">{kind.label}</div>
            {kind.description && <div className="text-muted-foreground">{kind.description}</div>}
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {data.channels.map((channel) => (
                <label key={channel.id} className="flex min-h-9 items-center gap-2">
                  <Switch
                    aria-label={`${kind.label}: ${channel.label}`}
                    aria-busy={prefs.isSaving(kind.id, channel.id)}
                    disabled={data.fixed?.[kind.id]?.includes(channel.id)}
                    checked={Boolean(data.values[kind.id]?.[channel.id])}
                    onCheckedChange={(enabled: boolean) =>
                      void prefs.toggle({ kind: kind.id, channel: channel.id, enabled })
                    }
                  />
                  {channel.label}
                </label>
              ))}
            </div>
          </div>
        ))}
        {error && (
          <div role="alert" className="flex flex-col items-start gap-2 pt-2 text-destructive">
            {error.message ?? (error.at === "load" ? t.prefsFailed : t.saveFailed)}
            {error.at === "load" && (
              <Button type="button" variant="outline" size="sm" onClick={() => void prefs.load()}>
                {t.retry}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
