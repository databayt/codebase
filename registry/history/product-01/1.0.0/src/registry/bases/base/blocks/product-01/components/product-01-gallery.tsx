"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { MediaFrame } from "@/components/atom/media-frame"
import type {
  Product01Color,
  Product01Tone,
} from "@/registry/bases/base/blocks/product-01/components/product-01"

const tints: Record<Product01Tone, string> = {
  stone: "bg-stone-500/20",
  emerald: "bg-emerald-600/20",
  sky: "bg-sky-600/20",
  amber: "bg-amber-600/20",
}

/** Thumbnail rail beside one large image; a swipe strip below `lg`. */
export function Product01Gallery({
  label,
  color,
}: {
  label: string
  color: Product01Color
}) {
  const [active, setActive] = React.useState(0)
  const { images } = color

  const frame = (index: number, thumbnail = false) => (
    <MediaFrame
      ratio="4/5"
      src={images[index].src}
      alt={thumbnail ? "" : `${images[index].label} – ${color.name}`}
      label={thumbnail ? undefined : `${images[index].label} · ${color.name}`}
      sizes={thumbnail ? "4rem" : "(min-width: 1024px) 40rem, 100vw"}
      className={cn(tints[color.tone], thumbnail && "rounded-md")}
    />
  )

  return (
    <section aria-label={label}>
      <div className="relative lg:hidden">
        <ul
          tabIndex={0}
          aria-label={label}
          onScroll={(event) => {
            const el = event.currentTarget
            // scrollLeft runs negative in right-to-left.
            if (el.clientWidth) setActive(Math.round(Math.abs(el.scrollLeft) / el.clientWidth))
          }}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-xl outline-none [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, index) => (
            <li key={image.label} className="w-full shrink-0 snap-center sm:px-24">
              {frame(index)}
            </li>
          ))}
        </ul>
        <p
          aria-hidden="true"
          className="pointer-events-none absolute end-3 bottom-3 rounded-full bg-background/90 px-2.5 py-1 text-xs tabular-nums"
        >
          <bdi dir="ltr">
            {active + 1} / {images.length}
          </bdi>
        </p>
      </div>

      <div className="hidden gap-3 lg:flex">
        <ul className="flex w-16 shrink-0 flex-col gap-2">
          {images.map((image, index) => (
            <li key={image.label}>
              <button
                type="button"
                aria-label={image.label}
                aria-pressed={index === active}
                onClick={() => setActive(index)}
                onPointerEnter={() => setActive(index)}
                className="block w-full rounded-md border-2 border-transparent p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground"
              >
                {frame(index, true)}
              </button>
            </li>
          ))}
        </ul>
        <div className="min-w-0 max-w-xl flex-1">{frame(Math.min(active, images.length - 1))}</div>
      </div>
    </section>
  )
}
