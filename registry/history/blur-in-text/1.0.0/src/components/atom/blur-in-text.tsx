"use client"

import * as React from "react"
import { motion, useReducedMotion } from "framer-motion"

export interface BlurInTextProps {
  children: React.ReactNode
  as?: "h1" | "h2" | "h3" | "p" | "span"
  /** Seconds. */
  duration?: number
  delay?: number
  className?: string
}

/** Heading that fades in from a blur when it enters the viewport. */
export function BlurInText({ children, as = "h2", duration = 1, delay = 0, className }: BlurInTextProps) {
  const reduce = useReducedMotion()
  const Tag = motion[as]

  return (
    <Tag
      initial={{ opacity: 0, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, filter: "blur(0px)" }}
      viewport={{ once: true }}
      transition={reduce ? { duration: 0 } : { duration, delay }}
      className={className}
    >
      {children}
    </Tag>
  )
}
