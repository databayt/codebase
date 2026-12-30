"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, Heart, ImageOff, Star } from "lucide-react"

import { cn } from "@/lib/utils"

import { plural, type StayLang, type StayStrings } from "./dictionary"
import { formatMoney } from "./money"
import type { Stay } from "./types"

const ROUND =
  "flex size-10 items-center justify-center rounded-full bg-background/90 text-foreground outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/60"

type Props = {
  stay: Stay
  t: StayStrings
  lang: StayLang
  currency: string
  nights: number
  active: boolean
  saved?: boolean
  onSave?: () => void
  onSelect?: () => void
  onActive: (id: string | null) => void
}

export function StayCard(props: Props) {
  const { stay, t, lang, currency, nights, active, saved, onSave, onSelect, onActive } = props
  const photos = stay.photos ?? []
  const [photo, setPhoto] = React.useState(0)
  const at = Math.min(photo, Math.max(0, photos.length - 1))
  const money = (minor: number) => formatMoney(minor, currency, lang)
  const [beforeTotal, afterTotal] = t.totalFor.split("{price}")

  return (
    <article
      data-stay={stay.id}
      onMouseEnter={() => onActive(stay.id)}
      onMouseLeave={() => onActive(null)}
      onFocus={() => onActive(stay.id)}
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        active && "border-primary ring-1 ring-primary"
      )}
    >
      <div className="relative aspect-4/3 bg-muted">
        {photos.length ? (
          <img src={photos[at]} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <ImageOff className="size-6" aria-hidden />
            {t.noPhoto}
          </div>
        )}
        {onSave && (
          <button
            type="button"
            aria-pressed={saved}
            aria-label={(saved ? t.unsave : t.save).replace("{name}", () => stay.title)}
            onClick={onSave}
            className={cn(ROUND, "absolute end-2 top-2")}
          >
            <Heart className={cn("size-5", saved && "fill-primary text-primary")} aria-hidden />
          </button>
        )}
        {photos.length > 1 && (
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
            <button
              type="button"
              aria-label={t.previousPhoto}
              onClick={() => setPhoto((at + photos.length - 1) % photos.length)}
              className={ROUND}
            >
              <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden />
            </button>
            <bdi className="rounded-full bg-background/90 px-2 py-0.5 text-xs tabular-nums">
              {at + 1} / {photos.length}
            </bdi>
            <button
              type="button"
              aria-label={t.nextPhoto}
              onClick={() => setPhoto((at + 1) % photos.length)}
              className={ROUND}
            >
              <ChevronRight className="size-5 rtl:rotate-180" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 text-sm">
        <div className="flex items-start justify-between gap-2">
          <h3 className="m-0 min-w-0 text-base font-semibold break-words text-foreground">
            {onSelect ? (
              <button
                type="button"
                data-title
                onClick={onSelect}
                className="min-h-8 rounded-sm text-start underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {stay.title}
              </button>
            ) : (
              <span data-title tabIndex={-1} className="outline-none focus-visible:underline">
                {stay.title}
              </span>
            )}
          </h3>
          {stay.rating !== undefined && (
            <span className="flex shrink-0 items-center gap-1 pt-1">
              <Star className="size-3.5 fill-current" aria-hidden />
              <span className="sr-only">{t.rating}</span>
              <bdi>{stay.rating.toFixed(1)}</bdi>
            </span>
          )}
        </div>
        <div className="text-muted-foreground">
          {[
            stay.area,
            stay.bedrooms ? plural(t.rooms, stay.bedrooms, lang) : "",
            stay.maxGuests ? plural(t.sleeps, stay.maxGuests, lang) : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <div className="mt-auto pt-2">
          <bdi className="text-base font-bold">{money(stay.price)}</bdi> {t.perNight}
        </div>
        {nights > 0 && (
          <div data-total className="text-muted-foreground">
            {beforeTotal}
            <bdi>{money(stay.total ?? stay.price * nights)}</bdi>
            {afterTotal?.replace("{nights}", plural(t.nights, nights, lang))}
          </div>
        )}
      </div>
    </article>
  )
}
