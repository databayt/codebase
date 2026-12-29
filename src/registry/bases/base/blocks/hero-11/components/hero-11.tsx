"use client"

import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Hero11Scene } from "@/registry/bases/base/blocks/hero-11/components/hero-11-scenes"

export type Hero11Dictionary = {
  label: string
  previous: string
  next: string
  pause: string
  play: string
  /** "{n}" and "{total}" are replaced. */
  position: string
  slides: {
    name: string
    title: string
    body: string
    action: { label: string; href: string }
  }[]
}

const tones = [
  "bg-primary text-primary-foreground",
  "bg-muted text-foreground",
  "bg-foreground text-background",
]

const slide = {
  enter: (from: number) => ({ x: `${from * 100}%`, opacity: from ? 1 : 0 }),
  center: { x: "0%", opacity: 1 },
  exit: (from: number) => ({ x: `${from * -100}%`, opacity: from ? 1 : 0 }),
}

/** Full-screen slider with autoplay, swipe, arrow keys and RTL-aware motion. */
export function Hero11({
  dictionary,
  lang,
  interval = 6000,
  onSlideChange,
  className,
}: {
  dictionary: Hero11Dictionary
  lang: "en" | "ar"
  interval?: number
  onSlideChange?: (index: number) => void
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const sign = lang === "ar" ? -1 : 1
  const reduced = !!useReducedMotion()
  const [[index, direction], setState] = React.useState([0, 1])
  const [stopped, setStopped] = React.useState(false)
  const [hovered, setHovered] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const paused = stopped || reduced || hovered || focused
  const total = dictionary.slides.length
  const current = dictionary.slides[index]
  const from = reduced ? 0 : direction * sign

  const show = (next: number, towards: number) => {
    const wrapped = (next + total) % total
    setState([wrapped, towards])
    onSlideChange?.(wrapped)
  }
  const step = (by: number) => show(index + by, by)
  const position = (n: number) =>
    dictionary.position
      .replace("{n}", String(n))
      .replace("{total}", String(total))

  return (
    <section
      dir={dir}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={dictionary.label}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Keyboard focus only: a mouse click on Play must be able to resume.
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setFocused(false)
      }
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
        e.preventDefault()
        step((e.key === "ArrowRight" ? 1 : -1) * sign)
      }}
      className={cn(
        "flex min-h-svh flex-col overflow-hidden bg-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
        className
      )}
    >
      <style>{`@keyframes hero-11-progress{from{scale:0 1}to{scale:1 1}}`}</style>
      <motion.div
        onPanEnd={(_, { offset }) => {
          const x = offset.x * sign
          if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(offset.y))
            step(x < 0 ? 1 : -1)
        }}
        aria-live={paused ? "polite" : "off"}
        className="relative flex-1 touch-pan-y overflow-hidden"
      >
        <AnimatePresence initial={false} custom={from}>
          <motion.div
            key={index}
            custom={from}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduced ? 0 : 0.6, ease: [0.4, 0, 0.2, 1] }}
            role="group"
            aria-roledescription="slide"
            aria-label={position(index + 1)}
            className={cn(
              "absolute inset-0 overflow-y-auto",
              tones[index % tones.length]
            )}
          >
            <div className="mx-auto grid min-h-full max-w-6xl items-center gap-6 px-6 py-10 md:grid-cols-2">
              <div className="flex flex-col items-start gap-5">
                <p className="text-sm font-medium opacity-80">{current.name}</p>
                <h1 className="font-heading text-4xl leading-tight font-black text-balance md:text-6xl md:leading-tight lg:text-7xl lg:leading-tight">
                  {current.title}
                </h1>
                <p className="max-w-md text-lg opacity-80">{current.body}</p>
                <Button
                  variant="outline"
                  className="h-11 rounded-full bg-background px-6 text-foreground dark:bg-background dark:hover:bg-muted"
                  nativeButton={false}
                  render={<a href={current.action.href} />}
                >
                  {current.action.label}
                </Button>
              </div>
              <Hero11Scene
                index={index}
                still={reduced}
                className="order-first mx-auto w-full max-w-56 md:order-last md:max-w-md"
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <ol className="flex min-w-0 flex-1 list-none gap-3">
            {dictionary.slides.map((item, i) => (
              <li key={item.name} className="min-w-0 flex-1">
                <button
                  type="button"
                  aria-label={`${position(i + 1)}: ${item.name}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => i !== index && show(i, i > index ? 1 : -1)}
                  className="flex min-h-11 w-full cursor-pointer flex-col justify-center gap-2 rounded-md text-start text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-current:text-foreground"
                >
                  <span className="truncate">
                    <span className="font-bold tabular-nums">{i + 1}</span>
                    <span className="ms-2 hidden sm:inline">{item.name}</span>
                  </span>
                  <span className="block h-1 overflow-hidden rounded-full bg-muted">
                    {i === index && (
                      <span
                        className="block h-full origin-left bg-primary rtl:origin-right"
                        // Its end is the autoplay clock, so pausing also holds the time left.
                        style={
                          reduced
                            ? undefined
                            : {
                                animation: `hero-11-progress ${interval}ms linear forwards`,
                                animationPlayState: paused
                                  ? "paused"
                                  : "running",
                              }
                        }
                        onAnimationEnd={() => step(1)}
                      />
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="ms-auto flex gap-1">
            {!reduced && (
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label={stopped ? dictionary.play : dictionary.pause}
                onClick={() => setStopped(!stopped)}
              >
                {stopped ? <PlayIcon /> : <PauseIcon />}
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label={dictionary.previous}
              onClick={() => step(-1)}
            >
              <ChevronLeftIcon className="rtl:rotate-180" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-11"
              aria-label={dictionary.next}
              onClick={() => step(1)}
            >
              <ChevronRightIcon className="rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
