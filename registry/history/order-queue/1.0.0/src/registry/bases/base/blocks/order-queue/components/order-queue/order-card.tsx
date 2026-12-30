"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { Slot, Hold } from "./board"
import type { QueueStrings } from "./dictionary"
import type { Order, Stage } from "./types"
import type { Problem } from "./use-order-queue"

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all))

export function duration(ms: number, t: QueueStrings) {
  const minutes = Math.max(0, Math.floor(ms / 60000))
  return minutes < 60
    ? fill(t.minutes, { m: minutes })
    : fill(t.hours, { h: Math.floor(minutes / 60), m: minutes % 60 })
}

type Props = {
  slot: Slot
  stages: Stage[]
  hold?: Hold
  problem?: Problem
  busy: boolean
  cancelling: boolean
  waited: number
  late: boolean
  reason: string | undefined
  t: QueueStrings
  onMove: (order: Order, to: string) => void
  onUndo: (id: string) => void
  onItem: (order: Order, itemId: string, done: boolean) => void
  onReason: (id: string, reason: string | undefined) => void
  onCancel: (order: Order, reason: string) => void
}

export function OrderCard({ slot, stages, hold, problem, busy, cancelling, waited, late, reason, t, ...actions }: Props) {
  const { order, left } = slot
  const at = stages.findIndex((stage) => stage.id === slot.column)
  const before = stages[at - 1]
  const after = stages[at + 1]
  const nameOf = (id: string | null) => stages.find((stage) => stage.id === id)?.name ?? ""
  const still = !!hold || !!left
  const final = at === stages.length - 1
  const heading = fill(t.order, { n: order.number })
  const [missing, setMissing] = React.useState(false)
  const field = React.useRef<HTMLTextAreaElement>(null)
  const cancelButton = React.useRef<HTMLButtonElement>(null)
  // The last stage cannot be cancelled, even if the reason was begun before.
  const open = reason !== undefined && !final
  // A card that arrives with its form open must not take the focus.
  const wasOpen = React.useRef(open)

  React.useEffect(() => {
    if (open && !wasOpen.current) field.current?.focus()
    else if (!open && wasOpen.current && document.activeElement === document.body) cancelButton.current?.focus()
    wasOpen.current = open
  }, [open])

  // A second tap of a double tap, or a held Enter, must not undo the first.
  const single = (event: React.MouseEvent, run: () => void) => {
    if (event.detail > 1) return
    if (hold && performance.now() - hold.at < 600) return
    run()
  }

  function confirm() {
    if (!reason?.trim()) {
      setMissing(true)
      return field.current?.focus()
    }
    actions.onCancel(order, reason.trim())
  }

  return (
    <li
      data-slot="order-card"
      data-order={order.id}
      data-still={still || undefined}
      tabIndex={-1}
      aria-label={heading}
      className={cn(
        "m-0 flex scroll-mt-4 flex-col gap-2 rounded-xl border-2 bg-card p-3 text-card-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        late && !still && "border-destructive"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-2xl font-bold tabular-nums">
          <bdi>{order.number}</bdi>
        </div>
        <div className="flex min-w-0 flex-col items-end gap-1 text-sm">
          <span className="rounded-full bg-muted px-2 py-0.5 font-medium">
            {t[order.kind]}
            {order.place ? (
              <>
                {" "}
                <bdi>{order.place}</bdi>
              </>
            ) : null}
          </span>
          {final ? null : (
            <span data-slot="order-wait" className={cn("tabular-nums", late ? "font-semibold text-destructive" : "text-muted-foreground")}>
              {fill(late ? t.late : t.waiting, { t: duration(waited, t) })}
            </span>
          )}
        </div>
      </div>

      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {order.items.map((item) => (
          <li key={item.id} className="m-0">
            <button
              type="button"
              data-item={item.id}
              aria-pressed={!!item.done}
              aria-disabled={still}
              onClick={() => (still ? undefined : actions.onItem(order, item.id, !item.done))}
              className="flex min-h-11 w-full items-start gap-2 rounded-lg p-1 text-start outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span aria-hidden className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border", item.done && "border-primary bg-primary text-primary-foreground")}>
                {item.done ? <Check className="size-4" /> : null}
              </span>
              <span className={cn("min-w-0 flex-1 break-words", item.done && "text-muted-foreground line-through")}>
                <span className="font-semibold">
                  <bdi>{item.quantity}×</bdi> <bdi>{item.name}</bdi>
                </span>
                {item.options?.length ? <span className="block text-sm">{item.options.join(" · ")}</span> : null}
                {item.note ? <span className="block text-sm font-medium" dir="auto">{item.note}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {order.note ? (
        <div dir="auto" className="rounded-lg bg-muted px-2 py-1 text-sm font-medium break-words">
          {order.note}
        </div>
      ) : null}

      {problem ? (
        <div role="alert" className="text-sm font-medium text-destructive">
          {problem.type === "conflict" ? t.conflict : `${t.failed} ${problem.error ?? ""}`}
        </div>
      ) : null}

      {open ? (
        <div className="flex flex-col gap-2">
          <Textarea
            ref={field}
            rows={2}
            maxLength={300}
            value={reason}
            readOnly={cancelling}
            aria-label={`${t.reason} ${heading}`}
            placeholder={t.reason}
            aria-invalid={missing && !reason.trim()}
            onChange={(event) => actions.onReason(order.id, event.target.value)}
          />
          {missing && !reason.trim() ? (
            <div role="alert" className="text-sm text-destructive">
              {t.reasonNeeded}
            </div>
          ) : null}
          {still ? (
            <div className="text-sm font-medium">{left ? (left.to ? fill(t.movedElsewhere, { stage: nameOf(left.to) }) : t.gone) : null}</div>
          ) : null}
          <div className="flex gap-2">
            <Button type="button" variant="destructive" className="h-12 flex-1" data-part="confirm" aria-disabled={cancelling || still} onClick={() => (cancelling || still ? undefined : confirm())}>
              {cancelling ? t.cancelling : t.confirmCancel}
            </Button>
            <Button type="button" variant="outline" className="h-12" data-part="keep" onClick={() => actions.onReason(order.id, undefined)}>
              {t.keep}
            </Button>
          </div>
        </div>
      ) : still ? (
        <div className="flex min-h-26 items-center gap-2">
          <div className="min-w-0 flex-1 text-sm font-medium">
            {left
              ? left.to
                ? fill(t.movedElsewhere, { stage: nameOf(left.to) })
                : t.gone
              : hold!.to
                ? fill(t.moved, { stage: nameOf(hold!.to) })
                : t.cancelled}
            {busy ? <span className="block text-muted-foreground">{t.saving}</span> : null}
          </div>
          {!left && hold?.to ? (
            <Button type="button" variant="outline" className="h-12 min-w-24" data-part="undo" onClick={(event) => single(event, () => actions.onUndo(order.id))}>
              {t.undo}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="flex min-h-26 flex-col justify-end gap-2">
          {after ? (
            <Button type="button" className="h-12 w-full text-base" data-part="advance" onClick={(event) => single(event, () => actions.onMove(order, after.id))}>
              {fill(t.advance, { stage: after.name })}
            </Button>
          ) : null}
          <div className="flex gap-2">
            {before ? (
              <Button type="button" variant="ghost" className="h-12 flex-1" data-part="back" onClick={(event) => single(event, () => actions.onMove(order, before.id))}>
                {fill(t.back, { stage: before.name })}
              </Button>
            ) : null}
            {final ? null : (
              <Button ref={cancelButton} type="button" variant="ghost" className="ms-auto h-12 text-destructive" data-part="cancel" onClick={() => actions.onReason(order.id, "")}>
                {t.cancel}
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  )
}
