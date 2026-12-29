"use client"

import * as React from "react"
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { PinnedGalleryDictionary } from "@/registry/bases/base/blocks/gallery-02/components/gallery-02"

export type Box = { top: number; left: number; width: number; height: number }

/** One photograph over the whole stage. It grows out of its card and shrinks back into it. */
export function GalleryViewer({
  dictionary,
  rtl,
  index,
  from,
  home,
  position,
  onSelect,
  onClose,
  onGrown,
}: {
  dictionary: PinnedGalleryDictionary
  rtl: boolean
  index: number
  from: Box
  /** Where the current card stands once the row has been scrolled to it. */
  home: Box
  position: string
  onSelect: (index: number) => void
  onClose: () => void
  onGrown: () => void
}) {
  const present = useIsPresent()
  // Safe to read here: the viewer is never part of the server render.
  const calm = useReducedMotion()
  const closer = React.useRef<HTMLButtonElement>(null)
  const { plates } = dictionary
  const plate = plates[index]
  const time = { duration: calm ? 0 : 0.55, ease: [0.65, 0, 0.35, 1] as const }
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }

  React.useEffect(() => closer.current?.focus({ preventScroll: true }), [])

  React.useEffect(() => {
    if (!present) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose()
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
      const next = index + (rtl ? -step : step)
      if (!step || next < 0 || next >= plates.length) return
      e.preventDefault()
      onSelect(next)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  })

  return (
    <motion.div
      role="dialog"
      aria-label={dictionary.viewerLabel}
      data-viewer
      inert={!present}
      className="absolute z-20 overflow-hidden bg-muted text-white"
      initial={{ ...from, borderRadius: 16 }}
      animate={{ top: 0, left: 0, width: "100%", height: "100%", borderRadius: 0 }}
      exit={{ ...home, borderRadius: 16, opacity: [1, 1, 0] }}
      transition={time}
      onAnimationComplete={() => present && onGrown()}
    >
      <AnimatePresence initial={false}>
        <motion.img key={plate.id} src={plate.src} alt={plate.alt} className="absolute inset-0 size-full object-cover" transition={time} {...fade} />
      </AnimatePresence>

      <motion.div className="absolute inset-0 flex flex-col justify-end" transition={{ ...time, delay: calm ? 0 : 0.25 }} {...fade} exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.15 } }}>
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 via-60% to-black/25" />

        <Button
          ref={closer}
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label={dictionary.close}
          onClick={onClose}
          className="absolute end-4 top-4 size-11 rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white focus-visible:ring-white md:end-8 md:top-8 dark:hover:bg-black/60"
        >
          <XIcon className="size-5" />
        </Button>
        <p className="absolute start-5 top-6 text-sm tabular-nums md:start-10 md:top-11" aria-live="polite">
          {position}
        </p>

        <div className="relative px-5 text-center">
          <p className="text-sm text-white/80">
            {plate.place} · <bdi>{plate.time}</bdi>
          </p>
          <h2 className="mt-2 font-heading text-4xl font-semibold tracking-tight text-balance md:text-7xl rtl:leading-snug rtl:tracking-normal">
            {plate.title}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-pretty text-white/85 md:text-base">{plate.note}</p>
        </div>

        <ul aria-label={dictionary.thumbsLabel} className="relative mx-auto my-0 mt-6 flex max-w-full list-none gap-2 overflow-x-auto p-2 pb-4 md:mt-10 md:gap-3 md:pb-8">
          {plates.map((p, i) => (
            <li key={p.id} className="shrink-0">
              <button
                type="button"
                data-thumb={i}
                aria-label={dictionary.showPlate.replace("{title}", p.title)}
                aria-current={i === index || undefined}
                onClick={() => onSelect(i)}
                className={cn(
                  "block h-14 w-12 cursor-pointer overflow-hidden rounded-lg outline-none transition-[opacity,translate] focus-visible:ring-3 focus-visible:ring-white md:h-16 md:w-24",
                  i === index ? "-translate-y-1 ring-2 ring-white" : "opacity-60 hover:opacity-100"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt="" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </motion.div>
  )
}
