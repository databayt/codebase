"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface RevealProps extends React.ComponentProps<"div"> {
  /** Milliseconds; stagger siblings with it. */
  delay?: number
}

/**
 * Fade and small rise, once, as the block scrolls into view. The server sends
 * it visible and only blocks below the fold are hidden after mount, so no-JS
 * and reduced-motion readers always see the content.
 */
export function Reveal({ delay = 0, className, style, ...props }: RevealProps) {
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (el.getBoundingClientRect().top < window.innerHeight) return

    el.dataset.reveal = "hidden"
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        el.dataset.reveal = "shown"
        observer.disconnect()
      },
      { rootMargin: "0px 0px -80px 0px" }
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      delete el.dataset.reveal
    }
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms`, ...style }}
      className={cn(
        "data-[reveal=hidden]:translate-y-6 data-[reveal=hidden]:opacity-0 data-[reveal=shown]:transition-[opacity,translate] data-[reveal=shown]:duration-700 data-[reveal=shown]:ease-out",
        className
      )}
      {...props}
    />
  )
}
