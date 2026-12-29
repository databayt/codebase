"use client"

import * as React from "react"
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion"

import { cn } from "@/lib/utils"

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.2, 1])
  return <motion.span style={{ opacity }}>{children}</motion.span>
}

/** Paragraph whose words light up one by one as it scrolls through the viewport. */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = React.useRef<HTMLParagraphElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.4"] })
  const words = text.split(/\s+/).filter(Boolean)

  return (
    <p ref={ref} className={cn("relative text-2xl font-medium text-pretty md:text-4xl", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {reduce
          ? text
          : words.map((word, i) => (
              <React.Fragment key={i}>
                <Word progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
                  {word}
                </Word>{" "}
              </React.Fragment>
            ))}
      </span>
    </p>
  )
}
