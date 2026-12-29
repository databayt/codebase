"use client"

import * as React from "react"
import { animate, useInView, useReducedMotion } from "framer-motion"

import { cn } from "@/lib/utils"

export interface CounterProps {
  value: number
  prefix?: string
  suffix?: string
  /** Seconds. */
  duration?: number
  /** BCP 47 locale, e.g. "ar-EG" for Arabic digits. */
  locale?: string
  className?: string
}

/** Counts from zero to a number once in view; the server renders the final number. */
export function Counter({ value, prefix = "", suffix = "", duration = 1.6, locale = "en", className }: CounterProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const reduce = useReducedMotion()
  const [current, setCurrent] = React.useState<number | null>(null)

  React.useEffect(() => {
    if (!inView || reduce) return
    const controls = animate(0, value, {
      duration,
      ease: "easeOut",
      onUpdate: setCurrent,
      onComplete: () => setCurrent(null),
    })
    return () => controls.stop()
  }, [inView, reduce, value, duration])

  // Count in the precision of the target, so 4.9 does not flash 2.4137.
  const digits = (String(value).split(".")[1] ?? "").length
  const format = (n: number) =>
    `${prefix}${new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)}${suffix}`

  return (
    <span ref={ref} className={cn("inline-block tabular-nums", className)}>
      <span className="sr-only">{format(value)}</span>
      <bdi aria-hidden="true">{format(current ?? value)}</bdi>
    </span>
  )
}
