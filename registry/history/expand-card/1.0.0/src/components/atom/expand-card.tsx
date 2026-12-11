"use client"

import * as React from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "framer-motion"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type ExpandCardItem = {
  title: string
  description: string
  /** Image URL (remote hosts must be allowed in next.config images). */
  src: string
  ctaText?: string
  ctaLink?: string
  /** Long-form body shown when the card is expanded. */
  content?: React.ReactNode
}

export interface ExpandCardProps {
  items: ExpandCardItem[]
  closeLabel?: string
  className?: string
}

/** Grid of cards that expand into a focused modal with a shared-layout animation. */
export function ExpandCard({ items, closeLabel = "Close", className }: ExpandCardProps) {
  const [active, setActive] = React.useState<ExpandCardItem | null>(null)
  const id = React.useId()
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  React.useEffect(() => {
    if (!active) return
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [active])

  React.useEffect(() => {
    if (!active) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setActive(null)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("touchstart", onDown)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("touchstart", onDown)
    }
  }, [active])

  return (
    <>
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 size-full bg-black/20"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {active && (
          <div className="fixed inset-0 z-50 grid place-items-center">
            <motion.button
              key={`close-${active.title}-${id}`}
              type="button"
              aria-label={closeLabel}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.05 } }}
              className="absolute end-2 top-2 flex size-6 items-center justify-center rounded-full bg-background text-foreground lg:hidden"
              onClick={() => setActive(null)}
            >
              <XIcon className="size-4" />
            </motion.button>
            <motion.div
              layoutId={`card-${active.title}-${id}`}
              ref={ref}
              className="flex h-full w-full max-w-lg flex-col overflow-hidden bg-card text-card-foreground sm:rounded-3xl md:h-fit md:max-h-[90%]"
            >
              <motion.div layoutId={`image-${active.title}-${id}`}>
                <Image
                  priority
                  width={500}
                  height={320}
                  src={active.src}
                  alt={active.title}
                  className="h-80 w-full object-cover object-top sm:rounded-t-lg"
                />
              </motion.div>
              <div>
                <div className="flex items-start justify-between gap-4 p-4">
                  <div>
                    <motion.h3 layoutId={`title-${active.title}-${id}`} className="text-base font-medium">
                      {active.title}
                    </motion.h3>
                    <motion.p
                      layoutId={`description-${active.title}-${id}`}
                      className="text-base text-muted-foreground"
                    >
                      {active.description}
                    </motion.p>
                  </div>
                  {active.ctaText && active.ctaLink && (
                    <motion.a
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      href={active.ctaLink}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"
                    >
                      {active.ctaText}
                    </motion.a>
                  )}
                </div>
                {active.content && (
                  <div className="relative px-4 pt-4">
                    <motion.div
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex h-40 flex-col items-start gap-4 overflow-auto pb-10 text-xs text-muted-foreground [mask:linear-gradient(to_bottom,white,white,transparent)] [scrollbar-width:none] md:h-fit md:text-sm lg:text-base"
                    >
                      {active.content}
                    </motion.div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ul className={cn("mx-auto grid w-full max-w-2xl grid-cols-1 items-start gap-4 md:grid-cols-2", className)}>
        {items.map((item) => (
          <motion.li
            layoutId={`card-${item.title}-${id}`}
            key={item.title}
            onClick={() => setActive(item)}
            className="flex cursor-pointer list-none flex-col rounded-xl p-4 hover:bg-accent"
          >
            <div className="flex w-full flex-col gap-4">
              <motion.div layoutId={`image-${item.title}-${id}`}>
                <Image
                  width={400}
                  height={240}
                  src={item.src}
                  alt={item.title}
                  className="h-60 w-full rounded-lg object-cover object-top"
                />
              </motion.div>
              <div className="flex flex-col items-center justify-center md:items-start">
                <motion.h3 layoutId={`title-${item.title}-${id}`} className="text-base font-medium">
                  {item.title}
                </motion.h3>
                <motion.p
                  layoutId={`description-${item.title}-${id}`}
                  className="text-base text-muted-foreground"
                >
                  {item.description}
                </motion.p>
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
    </>
  )
}
