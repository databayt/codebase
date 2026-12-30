"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Check, ExternalLink, RefreshCw, Share2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { TRACKING_DICTIONARY, type TrackingLang, type TrackingStrings } from "./dictionary"
import { ago, safeHref, zoneTime } from "./logic"
import { TrackingLookup } from "./tracking-lookup"
import { TrackingOperator, type OperatorActions } from "./tracking-operator"
import type { ReadResult, Snapshot, TrackingItem } from "./types"
import { usePolling, useServerNow, useSnapshot } from "./use-tracking"

type Given =
  /** `serverNow` is the server's clock when `item` was read. */
  | { item: TrackingItem; serverNow: string }
  /** Leave both out, with `onLookup`, to show the form that asks for a code. */
  | { item?: undefined; serverNow?: undefined }

export type TrackingProps = Given & OperatorActions & {
  /** An IANA zone, such as the one the route runs in. */
  timeZone: string
  onRefresh?: (request: { id: string; code: string }) => Promise<ReadResult>
  onLookup?: (code: string) => Promise<ReadResult>
  pollSeconds?: number
  /** Seconds without a report before the out of date notice. */
  staleAfter?: number
  /** Your own map, shown above the route. */
  map?: React.ReactNode
  lang?: TrackingLang
  strings?: Partial<TrackingStrings>
  className?: string
}

export function Tracking(props: TrackingProps) {
  const { item, onLookup, className } = props
  const params = useParams<{ lang?: string }>()
  const lang: TrackingLang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...TRACKING_DICTIONARY[lang], ...props.strings }
  const [found, setFound] = React.useState<Snapshot | null>(null)
  const [returned, setReturned] = React.useState(false)
  const [lost, setLost] = React.useState<string[]>([])
  const given = props.item ? { item: props.item, serverNow: props.serverNow } : found

  return (
    <div
      data-slot="tracking"
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("bg-card text-card-foreground flex w-full max-w-xl flex-col gap-4 rounded-xl border p-4", className)}
    >
      {lost.map((code) => (
        <p role="alert" key={code} className="text-destructive m-0 text-sm">{t.lost} <bdi>{code}</bdi></p>
      ))}
      {given ? (
        <View
          // Another item starts clean: no kept request, typed reason or open question follows it.
          key={given.item.id}
          {...props}
          given={given}
          lang={lang}
          t={t}
          takeFocus={!item}
          onLost={(code) => setLost((all) => [...new Set([...all, code])])}
          onBack={item ? undefined : () => {
            setFound(null)
            setReturned(true)
          }}
        />
      ) : onLookup ? (
        <TrackingLookup onLookup={onLookup} onFound={setFound} focus={returned} t={t} />
      ) : (
        <p className="text-muted-foreground m-0 text-sm">{t.nothing}</p>
      )}
    </div>
  )
}

type Point = { id: string; name: string; time: string; done: boolean; note: string; current: boolean }

/** Both the statuses and the stops are a line with dots; the words carry the meaning. */
function Line({ title, points }: { title: string; points: Point[] }) {
  if (!points.length) return null
  return (
    <div>
      <div className="mb-2 text-sm font-semibold">{title}</div>
      <ol aria-label={title} className="m-0 list-none p-0">
        {points.map((point, i) => (
          <li key={point.id} data-point={point.id} data-done={point.done} aria-current={point.current ? "step" : undefined}
            className="relative m-0 flex gap-3 pb-4 last:pb-0"
          >
            {i < points.length - 1 && (
              <span aria-hidden className={cn("absolute start-[11px] top-6 bottom-0 w-0.5", point.done ? "bg-primary" : "bg-border")} />
            )}
            <span
              aria-hidden
              className={cn(
                "bg-card relative flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                point.done && "bg-primary border-primary text-primary-foreground",
                point.current && "ring-ring ring-2 ring-offset-1"
              )}
            >
              {point.done && <Check className="size-3.5" />}
            </span>
            <span className="min-w-0 flex-1">
              <bdi className={cn("block text-sm wrap-anywhere", point.current && "font-semibold")}>{point.name}</bdi>
              <span className="text-muted-foreground block text-xs">
                {point.note}
                {point.time && <> · <bdi>{point.time}</bdi></>}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function View({
  given,
  lang,
  t,
  takeFocus,
  onLost,
  onBack,
  timeZone,
  onRefresh,
  onReach,
  onProblem,
  pollSeconds = 30,
  staleAfter = 300,
  map,
}: Omit<TrackingProps, "item" | "serverNow"> & {
  given: Snapshot
  lang: TrackingLang
  t: TrackingStrings
  takeFocus: boolean
  onLost: (code: string) => void
  onBack?: () => void
}) {
  const [{ item, serverNow }, accept] = useSnapshot(given)
  const now = useServerNow(serverNow)
  const active = item.state === "active"
  const poll = usePolling(
    active && onRefresh ? () => onRefresh({ id: item.id, code: item.code }) : null,
    pollSeconds,
    (result) => {
      // An answer about another item counts as a failure.
      if (result.item.id !== item.id) return false
      accept(result)
      return true
    }
  )
  const heading = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (takeFocus) heading.current?.focus()
  }, [takeFocus])
  const held = React.useRef<Element | null>(null)
  React.useEffect(() => {
    // The controls leave with the last stop, and must not take the focus with them.
    if (!held.current || held.current.isConnected) return
    held.current = null
    if (document.activeElement === document.body) heading.current?.focus()
  })
  const [shared, setShared] = React.useState<"" | "copied" | "manual">("")

  const time = zoneTime(lang, timeZone)
  const age = now === null ? null : Math.max(0, (now - Date.parse(item.updatedAt)) / 1000)
  const eta = active && item.eta ? time.range(item.eta.from, item.eta.to) : ""
  const share = safeHref(item.shareUrl)
  const contacts = (item.contacts ?? []).flatMap((contact) => {
    const href = safeHref(contact.href, true)
    return href ? [{ label: contact.label, href }] : []
  })
  const lastStep = item.steps.findLastIndex((step) => step.at)
  const lastStop = item.stops.findLastIndex((stop) => stop.reachedAt)
  const steps = item.steps.map((step, i) => ({
    id: step.id, name: step.name, done: !!step.at, current: i === lastStep,
    time: step.at ? time.at(step.at) : "", note: step.at ? t.done : t.waiting,
  }))
  const stops = item.stops.map((stop, i) => ({
    id: stop.id, name: stop.name, done: !!stop.reachedAt, current: i === lastStop,
    time: stop.reachedAt ? time.at(stop.reachedAt) : "",
    note: i === lastStop ? t.here : stop.reachedAt ? t.done : i === lastStop + 1 && active ? t.next : t.waiting,
  }))

  async function send() {
    const url = share!
    try {
      if (navigator.share) return await navigator.share({ url, title: item.title ?? item.code })
      await navigator.clipboard.writeText(url)
      setShared("copied")
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error)?.name !== "AbortError") setShared("manual")
    }
  }

  return (
    <div className="contents" onFocusCapture={(event) => { held.current = event.target }}>
      <div className="flex flex-wrap items-start gap-2">
        <div ref={heading} tabIndex={-1} data-slot="tracking-heading" className="min-w-0 flex-1">
          <div className="text-lg font-semibold wrap-anywhere"><bdi>{item.title ?? t.heading}</bdi></div>
          <div className="text-muted-foreground text-sm">{t.code}: <bdi>{item.code}</bdi></div>
        </div>
        <span data-slot="tracking-state" className="bg-muted rounded-full px-3 py-1 text-sm font-medium">{t.state[item.state]}</span>
      </div>

      {eta && (
        <div data-slot="tracking-eta" className="bg-muted rounded-lg p-3">
          <div className="text-muted-foreground text-xs">{t.eta}</div>
          <div className="text-base font-semibold"><bdi>{eta}</bdi></div>
        </div>
      )}
      {item.problem && (
        <p data-slot="tracking-problem" className="border-destructive m-0 rounded-lg border p-3 text-sm break-words">
          <strong>{t.problem}: </strong><bdi>{item.problem.reason}</bdi> <span className="text-muted-foreground">{time.at(item.problem.at)}</span>
        </p>
      )}

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-sm">
        <span data-slot="tracking-age">{age !== null && Number.isFinite(age) && `${t.updated}: ${ago(age, lang)}`}</span>
        {active && onRefresh && (
          <Button type="button" variant="ghost" size="sm" className="h-11" aria-disabled={poll.busy} onClick={poll.refresh}>
            <RefreshCw className={cn(poll.busy && "motion-safe:animate-spin")} />
            {poll.busy ? t.refreshing : t.refresh}
          </Button>
        )}
      </div>
      <div role="status" className="text-sm empty:hidden">
        {active && age !== null && age > staleAfter && <p data-slot="tracking-stale" className="text-destructive m-0">{t.stale}</p>}
        {poll.failed && <p data-slot="tracking-offline" className="text-destructive m-0">{t.offline}</p>}
      </div>

      {map && <div data-slot="tracking-map" className="overflow-hidden rounded-lg">{map}</div>}
      <Line title={t.route} points={stops} />
      <Line title={t.progress} points={steps} />
      <div className="text-muted-foreground text-xs">{t.timesIn} {time.zone}</div>

      {(contacts.length > 0 || share) && (
        <div className="flex flex-wrap gap-2">
          {contacts.map((contact) => (
            <a key={contact.href} href={contact.href} target="_blank" rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline" }), "h-11")}
            >
              <ExternalLink aria-hidden />
              {t.contact}: <bdi>{contact.label}</bdi>
            </a>
          ))}
          {share && (
            <Button type="button" variant="outline" className="h-11" onClick={send}>
              <Share2 />
              {t.share}
            </Button>
          )}
          <span role="status" className="self-center text-sm empty:hidden">{shared === "copied" ? t.copied : ""}</span>
          {shared === "manual" && share && (
            <Input readOnly dir="ltr" value={share} aria-label={t.copyByHand} onFocus={(e) => e.target.select()} />
          )}
        </div>
      )}

      {active && (onReach || onProblem) && (
        <TrackingOperator item={item} onReach={onReach} onProblem={onProblem} accept={accept} onLost={onLost} t={t} />
      )}
      {onBack && <Button type="button" variant="ghost" className="self-start" onClick={onBack}>{t.another}</Button>}
    </div>
  )
}
