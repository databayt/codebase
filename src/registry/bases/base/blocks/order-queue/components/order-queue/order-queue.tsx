"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Volume2, VolumeX } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { time, type Slot } from "./board"
import { QUEUE_DICTIONARY, type QueueLang, type QueueStrings } from "./dictionary"
import { duration, fill, OrderCard } from "./order-card"
import { useSound } from "./sound"
import type { Order, Stage } from "./types"
import { useOrderQueue, type QueueActions } from "./use-order-queue"

export type OrderQueueProps = QueueActions & {
  orders: Order[]
  stages: Stage[]
  /** The server's clock when `orders` were read. Pass a new one with every answer. */
  serverNow: string
  /** Minutes of waiting after which an order is late, unless its stage says otherwise. */
  lateAfter?: number
  /** Seconds without a new `serverNow` before the board says it is out of date. */
  staleAfter?: number
  /** Seconds a moved card stays where it was, with Undo. */
  undoSeconds?: number
  onRefresh?: () => unknown
  /** Defaults to the `[lang]` route param, then English. */
  lang?: QueueLang
  strings?: Partial<QueueStrings>
  className?: string
}

/** Milliseconds since `serverNow` last changed, on this device's steady timer. */
function useSince(serverNow: string) {
  const [clock, setClock] = React.useState({ serverNow, since: 0 })
  if (clock.serverNow !== serverNow && !(time(serverNow) < time(clock.serverNow))) {
    setClock({ serverNow, since: 0 })
  }
  React.useEffect(() => {
    const from = performance.now()
    const id = window.setInterval(() => {
      setClock((now) => ({ ...now, since: performance.now() - from }))
    }, 1000)
    return () => window.clearInterval(id)
  }, [clock.serverNow])
  return { now: time(clock.serverNow) + clock.since, since: clock.since }
}

export function OrderQueue({
  orders,
  stages,
  serverNow,
  lateAfter = 15,
  staleAfter = 60,
  undoSeconds = 8,
  onRefresh,
  onMove,
  onItem,
  onCancel,
  lang,
  strings,
  className,
}: OrderQueueProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...QUEUE_DICTIONARY[locale], ...strings }
  const queue = useOrderQueue({ orders, serverNow, holdFor: undoSeconds * 1000, onMove, onItem, onCancel })
  const clock = useSince(serverNow)
  const sound = useSound()
  const [reasons, setReasons] = React.useState<Record<string, string>>({})
  const stale = clock.since > staleAfter * 1000
  const root = React.useRef<HTMLDivElement>(null)

  // What arrives after the first render is announced. The first render is not news.
  const ids = queue.slots.map((slot) => slot.id)
  const [news, setNews] = React.useState(() => ({ seen: new Set(ids), count: 0, text: "" }))
  const fresh = queue.slots.filter((slot) => !news.seen.has(slot.id))
  if (fresh.length) {
    setNews({
      seen: new Set([...news.seen, ...ids]),
      count: news.count + 1,
      text: fresh.map((slot) => fill(t.arrived, { n: slot.order.number })).join(", "),
    })
  }
  const heard = React.useRef(0)
  const { play } = sound
  React.useEffect(() => {
    if (news.count === heard.current) return
    heard.current = news.count
    play()
  }, [news.count, play])

  const held = React.useRef<HTMLElement | null>(null)
  // Where the focus should go once the page has changed. Never from outside the board.
  const wanted = React.useRef<string[]>([])
  React.useEffect(() => {
    let targets = wanted.current
    wanted.current = []
    // A button that left the page took the focus with it: stay on its card.
    const was = held.current
    if (!targets.length && was && !was.isConnected && document.activeElement === document.body) {
      const id = was.dataset.card
      if (id) {
        const own = `[data-order="${CSS.escape(id)}"]`
        targets = [`${own} [data-part=advance]`, own]
      }
    }
    if (!targets.length) return
    const active = document.activeElement
    if (active && active !== document.body && !root.current?.contains(active)) return
    for (const selector of targets) {
      const target = root.current?.querySelector<HTMLElement>(selector)
      if (!target) continue
      target.focus({ preventScroll: true })
      if (target instanceof HTMLTextAreaElement) target.setSelectionRange(target.value.length, target.value.length)
      return
    }
  })

  const card = (column: string, id: string) =>
    `[data-column="${CSS.escape(column)}"] [data-order="${CSS.escape(id)}"]`
  const focusedCard = () => document.activeElement?.closest<HTMLElement>("[data-order]")

  const pressed = React.useRef(false)
  const tick = React.useRef(() => {})
  React.useEffect(() => {
    tick.current = () => {
      if (pressed.current) return
      const focused = focusedCard()
      const gone = queue.expire(performance.now())
      const lost = gone.find((slot: Slot) => focused?.matches(card(slot.column, slot.id)))
      if (!lost) return
      // To a neighbouring card, not one of its buttons: a second Enter must not move it.
      const column = queue.slots.filter((s) => s.column === lost.column && !gone.some((g) => g.id === s.id))
      const at = queue.slots.filter((s) => s.column === lost.column).findIndex((s) => s.id === lost.id)
      const neighbour = column[Math.min(at, column.length - 1)]
      wanted.current = [
        // Somebody writing a reason goes on writing where the order is now.
        ...(document.activeElement instanceof HTMLTextAreaElement ? [`[data-order="${CSS.escape(lost.id)}"] textarea`] : []),
        ...(neighbour ? [card(lost.column, neighbour.id)] : []),
        `[data-column="${CSS.escape(lost.column)}"] [data-slot=order-column-name]`,
      ]
    }
  })
  React.useEffect(() => {
    const id = window.setInterval(() => tick.current(), 250)
    const release = () => {
      pressed.current = false
    }
    window.addEventListener("pointerup", release)
    window.addEventListener("pointercancel", release)
    return () => {
      window.clearInterval(id)
      window.removeEventListener("pointerup", release)
      window.removeEventListener("pointercancel", release)
    }
  }, [])

  // A reason for an order that can no longer be cancelled is nothing to lose.
  const unsaved =
    queue.working ||
    queue.slots.some((slot) => !slot.left && slot.column !== stages[stages.length - 1]?.id && !!reasons[slot.id]?.trim())
  React.useEffect(() => {
    if (!unsaved) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [unsaved])

  // The update button goes away when new figures arrive; keep the focus on the board.
  const wasStale = React.useRef(false)
  const onRefreshButton = React.useRef(false)
  React.useEffect(() => {
    if (wasStale.current && !stale && onRefreshButton.current && document.activeElement === document.body) {
      root.current?.querySelector<HTMLElement>("[data-slot=order-title]")?.focus()
    }
    if (!stale) onRefreshButton.current = false
    wasStale.current = stale
  }, [stale])

  const [refreshing, setRefreshing] = React.useState(false)
  async function refresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await onRefresh?.()
    } catch {
      // The notice stays, which says it all.
    }
    setRefreshing(false)
  }

  function onReason(id: string, reason: string | undefined) {
    setReasons((all) => {
      const next = { ...all }
      if (reason === undefined) delete next[id]
      else next[id] = reason
      return next
    })
  }

  function move(order: Order, to: string) {
    if (focusedCard()?.dataset.order === order.id) wanted.current = [`${card(order.stage, order.id)} [data-part=undo]`]
    queue.move(order, to)
  }

  function undo(id: string) {
    const hold = queue.holds[id]
    if (hold) wanted.current = [`${card(hold.column, id)} [data-part=advance]`, card(hold.column, id)]
    queue.undo(id)
  }

  // A finished or refused cancellation closes its form; a refused one stays open.
  const done = Object.keys(reasons).filter((id) => queue.holds[id]?.to === null && !queue.busy(id))
  if (done.length) done.forEach((id) => onReason(id, undefined))

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="order-queue"
      onFocusCapture={(event) => {
        const target = event.target as HTMLElement
        // Noted now: once removed, an element no longer knows where it was.
        target.dataset.card = target.closest<HTMLElement>("[data-order]")?.dataset.order ?? ""
        held.current = target
      }}
      onPointerDownCapture={() => {
        pressed.current = true
        sound.wake()
      }}
      onKeyDownCapture={(event) => {
        sound.wake()
        // A held key repeats: one press, one step.
        if (event.repeat && (event.target as HTMLElement).tagName === "BUTTON") event.preventDefault()
      }}
      className={cn("flex w-full flex-col gap-3 p-3 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div data-slot="order-title" tabIndex={-1} className="text-lg font-semibold outline-none focus-visible:underline">
          {t.title}
        </div>
        <Button type="button" variant="outline" className="h-11 gap-2" data-slot="order-sound" aria-pressed={sound.state === "on"} aria-label={t.sound} onClick={sound.toggle}>
          {sound.state === "off" ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
          {sound.state === "on" ? t.soundOn : sound.state === "off" ? t.soundOff : t.soundWaiting}
        </Button>
      </div>

      <div role="status" data-slot="order-news" className="sr-only">
        {news.text}
      </div>

      {stale ? (
        <div data-slot="order-stale" className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-destructive p-3">
          <div role="status" className="flex-1 font-medium">
            {fill(t.stale, { t: duration(Math.max(clock.since, 60000), t) })}
          </div>
          {onRefresh ? (
            <Button type="button" variant="outline" className="h-11" aria-disabled={refreshing} onFocus={() => (onRefreshButton.current = true)} onClick={() => void refresh()}>
              {t.refresh}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid items-start gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(16rem,100%),1fr))]">
        {stages.map((stage, at) => {
          const column = queue.slots.filter((slot) => slot.column === stage.id)
          const count = column.filter((slot) => !slot.left && !queue.holds[slot.id]).length
          return (
            <section key={stage.id} data-column={stage.id} aria-label={stage.name} className="flex min-w-0 flex-col gap-2 rounded-xl bg-muted/50 p-2">
              <div data-slot="order-column-name" tabIndex={-1} className="flex items-center justify-between px-1 font-semibold outline-none focus-visible:underline">
                <span>{stage.name}</span>
                <span className="rounded-full bg-foreground px-2 text-sm text-background tabular-nums">{count}</span>
              </div>
              {column.length ? (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {column.map((slot) => {
                    const waited = clock.now - time(slot.order.placedAt)
                    const limit = stage.lateAfter ?? lateAfter
                    return (
                      <OrderCard
                        key={slot.id}
                        slot={slot}
                        stages={stages}
                        hold={queue.holds[slot.id]?.column === slot.column ? queue.holds[slot.id] : undefined}
                        problem={queue.problems[slot.id]}
                        busy={queue.busy(slot.id)}
                        cancelling={queue.cancelling(slot.id)}
                        waited={waited}
                        late={at < stages.length - 1 && waited >= limit * 60000}
                        reason={reasons[slot.id]}
                        t={t}
                        onMove={move}
                        onUndo={undo}
                        onItem={queue.item}
                        onReason={onReason}
                        onCancel={queue.cancel}
                      />
                    )
                  })}
                </ul>
              ) : (
                <div className="rounded-lg border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">{t.empty}</div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
