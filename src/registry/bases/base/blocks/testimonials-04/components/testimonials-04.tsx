"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type TestimonialItem = {
  name: string
  designation: string
  quote: string
  image: string
  /** Optional link wrapped around the name. */
  href?: string
}

export type TestimonialsDictionary = {
  eyebrow?: string
  title: string
  description: string
  previous: string
  next: string
  /** Counter label, `{current}` and `{total}` are replaced. */
  counter: string
  items: TestimonialItem[]
}

// Fixed tilts keep server and client markup identical.
const TILTS = [-6, -2, 1, 3, 8]

/**
 * Stacked-photo testimonials: the active card straightens and rises while the
 * quote beside it fades in word by word. Previous and next flip for RTL.
 */
export function Testimonials({
  dictionary,
  lang,
  autoplay = false,
  className,
}: {
  dictionary: TestimonialsDictionary
  lang: "en" | "ar"
  autoplay?: boolean
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const reduce = useReducedMotion()
  const { items } = dictionary
  const [active, setActive] = React.useState(0)

  const next = React.useCallback(
    () => setActive((i) => (i + 1) % items.length),
    [items.length]
  )
  const previous = () =>
    setActive((i) => (i - 1 + items.length) % items.length)

  React.useEffect(() => {
    if (!autoplay) return
    const timer = setInterval(next, 5000)
    return () => clearInterval(timer)
  }, [autoplay, next])

  const current = items[active]
  const counter = dictionary.counter
    .replace("{current}", String(active + 1))
    .replace("{total}", String(items.length))

  return (
    <section
      dir={dir}
      className={cn("mx-auto w-full max-w-5xl px-4 py-12 md:py-20", className)}
    >
      <header className="mb-10 flex flex-col items-center gap-2 text-center">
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

      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-20">
        <div className="relative h-80 w-full">
          <AnimatePresence>
            {items.map((item, index) => {
              const isActive = index === active
              const tilt = TILTS[index % TILTS.length]
              return (
                <motion.div
                  key={item.image}
                  initial={reduce ? false : { opacity: 0, scale: 0.9, rotate: tilt }}
                  animate={{
                    opacity: isActive ? 1 : 0.7,
                    scale: isActive ? 1 : 0.95,
                    rotate: isActive ? 0 : tilt,
                    zIndex: isActive ? 40 : items.length - index,
                    y: isActive && !reduce ? [0, -40, 0] : 0,
                  }}
                  exit={{ opacity: 0, scale: 0.9, rotate: tilt }}
                  transition={{ duration: reduce ? 0 : 0.4, ease: "easeInOut" }}
                  className="absolute inset-0 origin-bottom"
                  aria-hidden={!isActive}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={isActive ? item.name : ""}
                    loading="lazy"
                    className="size-full rounded-3xl object-cover object-center"
                  />
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>

        <div className="flex flex-col justify-between gap-8 py-2">
          <motion.div
            key={active}
            initial={reduce ? false : { y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            aria-live="polite"
          >
            <h3 className="text-2xl font-bold">
              {current.href ? (
                <a
                  href={current.href}
                  className="rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {current.name}
                </a>
              ) : (
                current.name
              )}
            </h3>
            <p className="text-sm text-muted-foreground">{current.designation}</p>
            <blockquote className="mt-6 text-lg text-foreground/80 md:mt-8">
              {current.quote.split(" ").map((word, i) => (
                <motion.span
                  key={`${active}-${i}`}
                  initial={reduce ? false : { filter: "blur(10px)", opacity: 0, y: 5 }}
                  animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut", delay: 0.02 * i }}
                  className="inline-block"
                >
                  {word}&nbsp;
                </motion.span>
              ))}
            </blockquote>
          </motion.div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="icon"
              className="rounded-full"
              onClick={previous}
            >
              <ArrowLeft aria-hidden="true" className="rtl:rotate-180" />
              <span className="sr-only">{dictionary.previous}</span>
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className="rounded-full"
              onClick={next}
            >
              <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
              <span className="sr-only">{dictionary.next}</span>
            </Button>
            <span className="ms-2 text-sm text-muted-foreground tabular-nums">
              {counter}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
