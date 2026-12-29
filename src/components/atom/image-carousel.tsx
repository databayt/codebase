"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { BlurImage } from "@/components/atom/blur-image"

export interface ImageCarouselProps {
  images: { src: string; alt: string; blurDataURL?: string }[]
  sizes?: string
  /** Load the first image eagerly. */
  eager?: boolean
  prevLabel?: string
  nextLabel?: string
  /** Overlays on top of the photos, e.g. a favourite button. */
  children?: React.ReactNode
  className?: string
}

/**
 * Photo strip for cards: native swipe, hover arrows and sliding dots. Only the
 * photos next to the current one load. The strip is LTR in every locale, so
 * the arrows are physical left and right.
 */
export function ImageCarousel({
  images,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw",
  eager = false,
  prevLabel = "Previous photo",
  nextLabel = "Next photo",
  children,
  className,
}: ImageCarouselProps) {
  const scroller = React.useRef<HTMLDivElement>(null)
  const [index, setIndex] = React.useState(0)
  const [seen, setSeen] = React.useState<ReadonlySet<number>>(() => new Set([0]))
  const last = images.length - 1

  const reveal = (center: number) =>
    setSeen((prev) => {
      const near = [center - 1, center, center + 1].filter((i) => i >= 0 && i <= last && !prev.has(i))
      return near.length ? new Set([...prev, ...near]) : prev
    })

  const goTo = (event: React.MouseEvent, target: number) => {
    // The carousel often sits inside a card link.
    event.preventDefault()
    event.stopPropagation()
    const el = scroller.current
    if (!el) return
    reveal(target)
    el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" })
  }

  const arrow =
    "absolute top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground opacity-0 shadow-md transition-opacity outline-none group-hover/carousel:opacity-100 hover:bg-background focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50"

  return (
    <div
      className={cn("group/carousel relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted", className)}
      onPointerEnter={() => reveal(index)}
      onTouchStart={() => reveal(index)}
    >
      <div
        ref={scroller}
        dir="ltr"
        onScroll={(event) => {
          const el = event.currentTarget
          if (!el.clientWidth) return
          const next = Math.min(last, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)))
          if (next === index) return
          setIndex(next)
          reveal(next)
        }}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <div key={i} className="relative size-full flex-none snap-center overflow-hidden">
            {seen.has(i) && (
              <BlurImage
                src={image.src}
                alt={image.alt}
                blurDataURL={image.blurDataURL}
                fill
                sizes={sizes}
                loading={eager && i === 0 ? "eager" : "lazy"}
                className="object-cover"
              />
            )}
          </div>
        ))}
      </div>

      {index > 0 && (
        <button
          type="button"
          aria-label={prevLabel}
          onClick={(event) => goTo(event, index - 1)}
          className={cn(arrow, "left-2")}
        >
          <ChevronLeftIcon className="size-4" />
        </button>
      )}
      {index < last && (
        <button
          type="button"
          aria-label={nextLabel}
          onClick={(event) => goTo(event, index + 1)}
          className={cn(arrow, "right-2")}
        >
          <ChevronRightIcon className="size-4" />
        </button>
      )}
      <CarouselDots count={images.length} active={index} className="absolute bottom-3 left-1/2 -translate-x-1/2" />
      {children}
    </div>
  )
}

const SPACE = 11
const WINDOW = 5

/** At most five dots; longer sets slide, and the dots at a side with more shrink. */
export function CarouselDots({ count, active, className }: { count: number; active: number; className?: string }) {
  if (count <= 1) return null
  const visible = Math.min(count, WINDOW)
  const start = Math.max(0, Math.min(active - 2, count - WINDOW))

  const scale = (i: number) => {
    const fromStart = start > 0 ? i - start : WINDOW
    const fromEnd = start < count - WINDOW ? start + visible - 1 - i : WINDOW
    const edge = Math.min(fromStart, fromEnd)
    return edge <= 0 ? 0.66 : edge === 1 ? 0.83 : 1
  }

  return (
    <div
      aria-hidden="true"
      dir="ltr"
      className={cn("pointer-events-none overflow-clip drop-shadow", className)}
      style={{ width: visible * SPACE }}
    >
      <div
        className="flex transition-transform duration-250 motion-reduce:transition-none"
        style={{ transform: `translateX(${-start * SPACE}px)` }}
      >
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            className={cn("mx-[2.5px] size-1.5 flex-none rounded-full transition", i === active ? "bg-white" : "bg-white/60")}
            style={{ transform: `scale(${scale(i)})` }}
          />
        ))}
      </div>
    </div>
  )
}
