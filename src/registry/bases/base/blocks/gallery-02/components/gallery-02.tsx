"use client"

import * as React from "react"
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion"

import { cn } from "@/lib/utils"
import {
  GalleryViewer,
  type Box,
} from "@/registry/bases/base/blocks/gallery-02/components/gallery-02-viewer"

export type Plate = {
  id: string
  title: string
  place: string
  time: string
  note: string
  alt: string
  src: string
}

export type PinnedGalleryDictionary = {
  kicker: string
  title: string
  statement: string
  hint: string
  end: string
  rowLabel: string
  /** `{number}` and `{title}` are replaced. */
  openPlate: string
  viewerLabel: string
  thumbsLabel: string
  /** `{title}` is replaced. */
  showPlate: string
  close: string
  /** `{current}` and `{total}` are replaced. */
  position: string
  plates: Plate[]
}

const REDUCED = "(prefers-reduced-motion: reduce)"

/** A row of tall photographs that the page's own scroll walks sideways; any of them grows to fill the screen. */
export function PinnedGallery({
  dictionary,
  lang,
  className,
  onOpen,
}: {
  dictionary: PinnedGalleryDictionary
  lang: "en" | "ar"
  className?: string
  onOpen?: (plate: Plate) => void
}) {
  const rtl = lang === "ar"
  const { plates } = dictionary
  const last = plates.length - 1
  const section = React.useRef<HTMLElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const cards = React.useRef<(HTMLButtonElement | null)[]>([])
  const [current, setCurrent] = React.useState(0)
  const [open, setOpen] = React.useState<{ index: number; from: Box; home: Box } | null>(null)
  const returnTo = React.useRef<number | null>(null)
  const anchor = React.useRef(0)
  const restoring = React.useRef(false)

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] })
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (!window.matchMedia(REDUCED).matches) setCurrent(Math.round(p * last))
  })

  const number = new Intl.NumberFormat(rtl ? "ar-u-nu-arab" : "en", { minimumIntegerDigits: 2 })
  const position = dictionary.position
    .replace("{current}", number.format(current + 1))
    .replace("{total}", number.format(plates.length))

  /** Scrolls the page to where card `index` stands in the middle of the stage. */
  const park = (index: number) => {
    const el = section.current!
    if (window.matchMedia(REDUCED).matches) {
      cards.current[index]?.scrollIntoView({ block: "nearest", inline: "center" })
      stage.current!.scrollIntoView({ block: "nearest" })
    } else {
      const travel = el.offsetHeight - window.innerHeight
      window.scrollTo({
        top: window.scrollY + el.getBoundingClientRect().top + (index / last) * travel,
        behavior: "instant",
      })
    }
    anchor.current = window.scrollY
    setCurrent(index)
  }

  const show = (index: number) => {
    const bounds = stage.current!.getBoundingClientRect()
    const frame = cards.current[index]!.firstElementChild!.getBoundingClientRect()
    const from = { top: frame.top - bounds.top, left: frame.left - bounds.left, width: frame.width, height: frame.height }
    setOpen({ index, from, home: { ...from, left: (bounds.width - frame.width) / 2 } })
    anchor.current = window.scrollY
    setCurrent(index)
    onOpen?.(plates[index])
  }

  const select = (index: number) => {
    setOpen((now) => now && { ...now, index })
    park(index)
    onOpen?.(plates[index])
  }

  // The row is moved only while the viewer covers it, so it is never seen to jump.
  const grown = () => {
    if (open) park(open.index)
  }

  const close = () => {
    if (open) park(open.index)
    setOpen(null)
  }

  const opened = open?.index ?? null
  React.useEffect(() => {
    if (opened !== null) {
      returnTo.current = opened
    } else if (returnTo.current !== null) {
      // Giving focus back must not scroll the page: the reader may have just scrolled away.
      restoring.current = true
      cards.current[returnTo.current]?.focus({ preventScroll: true })
      restoring.current = false
      returnTo.current = null
    }
  }, [opened])

  // Scrolling on is leaving: the viewer closes rather than riding along over a row that has moved.
  React.useEffect(() => {
    if (opened === null) return
    const onScroll = () => {
      if (Math.abs(window.scrollY - anchor.current) > 80) setOpen(null)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [opened])

  return (
    <section
      ref={section}
      dir={rtl ? "rtl" : "ltr"}
      aria-labelledby="gallery-02-title"
      className={cn(
        "relative bg-background [--card:min(72vw,40svh)] [--gap:1.25rem] [--travel:calc(var(--count)*(var(--card)+var(--gap)))] motion-safe:h-[calc(100svh+var(--travel))] md:[--gap:2rem]",
        className
      )}
      style={{ "--count": last, "--sign": rtl ? 1 : -1 } as React.CSSProperties}
    >
      <motion.div
        ref={stage}
        className="top-0 h-svh overflow-clip motion-safe:sticky motion-reduce:relative"
        style={{ "--p": scrollYProgress } as never}
      >
        <div inert={open !== null} className="flex h-full flex-col justify-between gap-4 py-5 md:py-8">
          <header className="flex items-end justify-between gap-4 px-5 md:px-10">
            <div>
              <p className="text-sm text-muted-foreground">{dictionary.kicker}</p>
              <h1 id="gallery-02-title" className="mt-1 font-heading text-2xl font-semibold tracking-tight text-balance md:text-4xl rtl:tracking-normal">
                {dictionary.title}
              </h1>
            </div>
            <p className="shrink-0 pb-1 text-sm tabular-nums" aria-live="polite">
              <span className="sr-only">{position}</span>
              <span aria-hidden="true" data-counter>
                {number.format(current + 1)} / {number.format(plates.length)}
              </span>
            </p>
          </header>

          <div
            className="@container motion-reduce:snap-x motion-reduce:snap-mandatory motion-reduce:overflow-x-auto"
            onScroll={(e) => {
              const step = cards.current[1]!.offsetLeft - cards.current[0]!.offsetLeft
              setCurrent(Math.min(last, Math.round(Math.abs(e.currentTarget.scrollLeft / step))))
            }}
          >
            <div className="relative w-max motion-safe:translate-x-[calc(var(--p,0)*var(--travel)*var(--sign))] motion-safe:will-change-transform">
              <div className="absolute inset-y-0 start-0 hidden w-[calc(50cqw-var(--card)/2-var(--gap))] flex-col justify-end ps-10 pb-16 lg:flex">
                <p className="max-w-xs text-lg leading-relaxed text-pretty text-muted-foreground">{dictionary.statement}</p>
              </div>
              <ol aria-label={dictionary.rowLabel} className="m-0 flex w-max list-none gap-(--gap) px-[calc(50cqw-var(--card)/2)] py-1">
                {plates.map((plate, i) => (
                  <li key={plate.id} className="w-(--card) shrink-0 snap-center" style={{ "--at": i / last } as React.CSSProperties}>
                    <button
                      ref={(el) => {
                        cards.current[i] = el
                      }}
                      type="button"
                      data-card={i}
                      aria-label={dictionary.openPlate.replace("{number}", number.format(i + 1)).replace("{title}", plate.title)}
                      onClick={() => show(i)}
                      onFocus={(e) => {
                        if (!restoring.current && e.currentTarget.matches(":focus-visible")) park(i)
                      }}
                      className="group block w-full cursor-pointer rounded-2xl text-start outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <span className="relative block aspect-[5/7] overflow-hidden rounded-2xl bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={plate.src}
                          alt={plate.alt}
                          draggable={false}
                          className="absolute inset-0 size-full object-cover motion-safe:translate-x-[calc(clamp(-1,(var(--p,0)-var(--at))*var(--count)/2,1)*var(--sign)*-7%)] motion-safe:scale-[1.16]"
                        />
                      </span>
                      <span className="mt-3 flex items-baseline justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate font-medium underline-offset-4 group-hover:underline">{plate.title}</span>
                          <span className="block truncate text-sm text-muted-foreground">{plate.place}</span>
                        </span>
                        <span className="text-sm text-muted-foreground tabular-nums" aria-hidden="true">
                          {number.format(i + 1)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <p aria-hidden="true" className="absolute inset-y-0 end-0 hidden w-[calc(50cqw-var(--card)/2-var(--gap))] items-center justify-center text-sm text-muted-foreground lg:flex">
                {dictionary.end}
              </p>
            </div>
          </div>

          <footer className="flex items-center gap-4 px-5 md:px-10">
            <div aria-hidden="true" className="flex flex-1 gap-1.5">
              {plates.map((plate, i) => (
                <span key={plate.id} className={cn("h-1 flex-1 rounded-full transition-colors", i <= current ? "bg-foreground" : "bg-border")} />
              ))}
            </div>
            <p className="hidden text-sm text-muted-foreground motion-safe:sm:block">{dictionary.hint}</p>
          </footer>
        </div>

        <AnimatePresence>
          {open && (
            <GalleryViewer
              key="viewer"
              dictionary={dictionary}
              rtl={rtl}
              index={open.index}
              from={open.from}
              home={open.home}
              position={position}
              onSelect={select}
              onClose={close}
              onGrown={grown}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}
