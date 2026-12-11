"use client"

import * as React from "react"
import { motion, useScroll, useTransform } from "motion/react"

import { cn } from "@/lib/utils"

export type TimelineEntry = {
  /** The marker, usually a year. */
  title: string
  /** Paragraph lines for this entry. */
  body: string[]
  /** Optional image gallery (2 or 4 look best). */
  images?: { src: string; alt: string }[]
}

export type TimelineDictionary = {
  eyebrow?: string
  title: string
  description: string
  entries: TimelineEntry[]
}

/**
 * Scroll-driven timeline: a vertical rail fills as the section scrolls past
 * and each entry pins its marker while its content scrolls.
 */
export function Timeline({
  dictionary,
  lang,
  className,
}: {
  dictionary: TimelineDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const containerRef = React.useRef<HTMLDivElement>(null)
  const railRef = React.useRef<HTMLOListElement>(null)
  const [height, setHeight] = React.useState(0)

  React.useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    const measure = () => setHeight(rail.getBoundingClientRect().height)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rail)
    return () => observer.disconnect()
  }, [])

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 10%", "end 50%"],
  })
  const fillHeight = useTransform(scrollYProgress, [0, 1], [0, height])
  const fillOpacity = useTransform(scrollYProgress, [0, 0.1], [0, 1])

  return (
    <section
      dir={dir}
      ref={containerRef}
      className={cn("mx-auto w-full max-w-5xl px-4 py-12 md:py-20", className)}
    >
      <header className="mb-4 flex flex-col gap-2 md:mb-10">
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

      <ol ref={railRef} className="relative pb-10">
        {dictionary.entries.map((entry) => (
          <li
            key={entry.title}
            className="flex justify-start pt-10 md:gap-10 md:pt-24"
          >
            <div className="sticky top-40 z-10 flex max-w-xs items-center self-start md:w-full lg:max-w-sm">
              <div className="absolute flex size-10 items-center justify-center rounded-full bg-background md:start-3">
                <div className="size-4 rounded-full border bg-muted" />
              </div>
              <h3 className="hidden text-xl font-bold text-muted-foreground md:block md:ps-20 md:text-5xl">
                {entry.title}
              </h3>
            </div>

            <div className="relative w-full ps-14 pe-2 md:ps-4">
              <h3 className="mb-4 block text-2xl font-bold text-muted-foreground md:hidden">
                {entry.title}
              </h3>
              <div className="mb-8 flex flex-col gap-2 text-sm text-foreground md:text-base">
                {entry.body.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              {entry.images && entry.images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  {entry.images.map((image) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={image.src}
                      src={image.src}
                      alt={image.alt}
                      loading="lazy"
                      className="h-24 w-full rounded-lg object-cover shadow-sm ring-1 ring-foreground/5 md:h-44 lg:h-56"
                    />
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}

        {/* Rail and its scroll-linked fill */}
        <div
          aria-hidden="true"
          style={{ height }}
          className="absolute start-6 top-0 w-0.5 overflow-hidden bg-gradient-to-b from-transparent via-border to-transparent [mask-image:linear-gradient(to_bottom,transparent_0%,black_10%,black_90%,transparent_100%)] md:start-8"
        >
          <motion.div
            style={{ height: fillHeight, opacity: fillOpacity }}
            className="absolute inset-x-0 top-0 w-0.5 rounded-full bg-gradient-to-b from-primary via-primary/60 to-transparent"
          />
        </div>
      </ol>
    </section>
  )
}
