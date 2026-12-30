"use client"

import { Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"

import type { TicketsLang, TicketsStrings } from "./dictionary"
import { formatMoment, formatMoney } from "./format"
import { mostOf, saleState } from "./rules"
import type { TicketType } from "./types"

type Props = {
  types: TicketType[]
  quantities: Record<string, number>
  now: number | null
  t: TicketsStrings
  lang: TicketsLang
  currency: string
  timeZone: string
  onQuantity: (id: string, quantity: number) => void
}

export function TicketChoice(props: Props) {
  const { types, quantities, now, t, lang, currency, timeZone, onQuantity } = props
  const when = (instant: string) => formatMoment(instant, lang, timeZone)

  return (
    <div className="flex flex-col gap-3">
      {types.every((type) => saleState(type, now) === "soldOut") && (
        <div className="text-sm font-medium">{t.allGone}</div>
      )}
      {types.map((type) => {
        const state = saleState(type, now)
        const most = mostOf(type)
        const quantity = state === "open" ? Math.min(quantities[type.id] ?? 0, most) : 0
        const note = {
          soon: type.salesStart && t.opens.replace("{when}", () => when(type.salesStart!)),
          ended: t.closed,
          soldOut: t.soldOut,
          unknown: t.checking,
          open: [
            type.left !== undefined && t.left.replace("{n}", String(type.left)),
            t.limit.replace("{n}", String(type.limit)),
            type.salesEnd && t.closes.replace("{when}", () => when(type.salesEnd!)),
          ]
            .filter(Boolean)
            .join(" · "),
        }[state]
        return (
          <div
            key={type.id}
            role="group"
            aria-label={type.name}
            data-type={type.id}
            data-state={state}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3"
          >
            <div className="min-w-0 flex-1 basis-48">
              <div className="font-semibold break-words">{type.name}</div>
              {type.description && (
                <div className="text-sm text-muted-foreground">{type.description}</div>
              )}
              <div className="text-sm font-medium">
                {type.price ? <bdi>{formatMoney(type.price, currency, lang)}</bdi> : t.free}
              </div>
              <div data-note suppressHydrationWarning className="text-xs text-muted-foreground">
                {note}
              </div>
            </div>
            {state === "open" && (
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  data-fewer
                  className="size-11 rounded-full aria-disabled:opacity-40"
                  aria-label={`${t.fewer}: ${type.name}`}
                  aria-disabled={quantity === 0}
                  onClick={() => quantity > 0 && onQuantity(type.id, quantity - 1)}
                >
                  <Minus aria-hidden />
                </Button>
                <output className="min-w-6 text-center tabular-nums">{quantity}</output>
                <Button
                  type="button"
                  variant="outline"
                  data-more
                  className="size-11 rounded-full aria-disabled:opacity-40"
                  aria-label={`${t.more}: ${type.name}`}
                  aria-disabled={quantity >= most}
                  onClick={() => quantity < most && onQuantity(type.id, quantity + 1)}
                >
                  <Plus aria-hidden />
                </Button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
