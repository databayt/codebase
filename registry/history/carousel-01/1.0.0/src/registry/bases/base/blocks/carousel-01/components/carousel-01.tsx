"use client"

import * as React from "react"
import { ArrowRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type CarouselSlide = {
  title: string
  action: { label: string; href: string }
  image: string
  alt: string
}

export type CarouselDictionary = {
  eyebrow?: string
  title: string
  description: string
  label: string
  previous: string
  next: string
  slides: CarouselSlide[]
}

function Slide({
  slide,
  active,
  onSelect,
  dir,
}: {
  slide: CarouselSlide
  active: boolean
  onSelect: () => void
  dir: "ltr" | "rtl"
}) {
  const ref = React.useRef<HTMLLIElement>(null)

  // Parallax: the image drifts opposite the pointer while the slide is active.
  const handleMove = (event: React.PointerEvent) => {
    const el = ref.current
    if (!el || !active) return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--x", `${event.clientX - (r.left + r.width / 2)}px`)
    el.style.setProperty("--y", `${event.clientY - (r.top + r.height / 2)}px`)
  }
  const handleLeave = () => {
    ref.current?.style.setProperty("--x", "0px")
    ref.current?.style.setProperty("--y", "0px")
  }

  return (
    <li
      ref={ref}
      aria-roledescription="slide"
      aria-hidden={!active}
      onClick={onSelect}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn(
        "relative mx-[3vmin] flex size-[70vmin] max-h-[32rem] max-w-[32rem] shrink-0 flex-col items-center justify-center text-center text-white transition-transform duration-500 ease-out [transform-origin:bottom]",
        active ? "scale-100" : "scale-[0.98] [transform:perspective(1200px)_rotateX(8deg)] cursor-pointer"
      )}
    >
      <div className="absolute inset-0 overflow-hidden rounded-2xl bg-muted">
        <div
          className="absolute -inset-[10%] transition-transform duration-150 ease-out"
          style={{
            transform: active
              ? "translate3d(calc(var(--x, 0px) / 30), calc(var(--y, 0px) / 30), 0)"
              : undefined,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.image}
            alt={slide.alt}
            loading="lazy"
            className={cn(
              "size-full object-cover transition-opacity duration-500",
              active ? "opacity-100" : "opacity-50"
            )}
          />
        </div>
        {active && <div className="absolute inset-0 bg-black/35" />}
      </div>

      <article
        dir={dir}
        className={cn(
          "relative p-[4vmin] transition-opacity duration-700",
          active ? "visible opacity-100" : "invisible opacity-0"
        )}
      >
        <h3 className="text-lg font-semibold text-balance md:text-2xl lg:text-4xl">
          {slide.title}
        </h3>
        <Button
          variant="secondary"
          size="lg"
          className="mt-6 h-11 rounded-2xl bg-white px-5 text-black hover:bg-white/90"
          nativeButton={false}
          render={<a href={slide.action.href} tabIndex={active ? 0 : -1} />}
        >
          {slide.action.label}
        </Button>
      </article>
    </li>
  )
}

/**
 * Centered slide carousel: the current slide is flat and full-color, its
 * neighbours tilt back and dim. Click a neighbour or use the arrows. The
 * track runs left to right in both directions; the controls and slide text
 * follow the page direction.
 */
export function Carousel({
  dictionary,
  lang,
  className,
}: {
  dictionary: CarouselDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const { slides } = dictionary
  const [current, setCurrent] = React.useState(0)

  const go = (delta: number) =>
    setCurrent((i) => (i + delta + slides.length) % slides.length)

  return (
    <section
      dir={dir}
      className={cn(
        "mx-auto flex w-full max-w-6xl flex-col items-center gap-10 overflow-hidden px-4 py-12 md:py-20",
        className
      )}
    >
      <header className="flex flex-col items-center gap-2 text-center">
        {dictionary.eyebrow && (
          <p className="text-sm font-medium text-muted-foreground">
            {dictionary.eyebrow}
          </p>
        )}
        <h2 className="font-heading text-3xl font-bold text-balance md:text-5xl">
          {dictionary.title}
        </h2>
        <p className="max-w-prose text-base text-muted-foreground md:text-lg">
          {dictionary.description}
        </p>
      </header>

      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={dictionary.label}
        className="flex w-full flex-col items-center gap-6"
      >
        {/* Viewport shows exactly one slide; the track slides behind it. */}
        <div
          dir="ltr"
          className="relative h-[70vmin] max-h-[32rem] w-[calc(70vmin+6vmin)] max-w-[calc(32rem+6vmin)] overflow-visible"
        >
          <ul
            className="flex transition-transform duration-700 ease-in-out"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {slides.map((slide, i) => (
              <Slide
                key={slide.title}
                slide={slide}
                active={i === current}
                onSelect={() => setCurrent(i)}
                dir={dir}
              />
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="icon-lg"
            className="rounded-full"
            onClick={() => go(-1)}
          >
            <ArrowRight aria-hidden="true" className="rotate-180 rtl:rotate-0" />
            <span className="sr-only">{dictionary.previous}</span>
          </Button>
          <Button
            variant="secondary"
            size="icon-lg"
            className="rounded-full"
            onClick={() => go(1)}
          >
            <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
            <span className="sr-only">{dictionary.next}</span>
          </Button>
        </div>
      </div>
    </section>
  )
}
