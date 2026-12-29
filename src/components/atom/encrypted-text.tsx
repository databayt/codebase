"use client"

import * as React from "react"
import { useInView, useReducedMotion } from "framer-motion"

import { cn } from "@/lib/utils"

const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#$%&*+"
const ARABIC = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي"

export interface EncryptedTextProps {
  text: string
  /** Milliseconds per revealed character. */
  speed?: number
  /** Characters to scramble with; picked from the text's script by default. */
  charset?: string
  /** Classes for the part that is still scrambled. */
  scrambledClassName?: string
  className?: string
}

/** Text that decodes itself, one character at a time, when it scrolls into view. */
export function EncryptedText({ text, speed = 50, charset, scrambledClassName, className }: EncryptedTextProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [frame, setFrame] = React.useState<{ shown: string; scrambled: string } | null>(null)

  React.useEffect(() => {
    if (!inView || reduce) return
    const set = charset ?? (/[\u0600-\u06FF]/.test(text) ? ARABIC : LATIN)
    const chars = Array.from(text)
    let revealed = 0

    const timer = setInterval(() => {
      if (revealed > chars.length) {
        clearInterval(timer)
        setFrame(null)
        return
      }
      setFrame({
        shown: chars.slice(0, revealed).join(""),
        scrambled: chars
          .slice(revealed)
          .map((char) => (/\s/.test(char) ? char : set[Math.floor(Math.random() * set.length)]))
          .join(""),
      })
      revealed += 1
    }, speed)

    return () => clearInterval(timer)
  }, [inView, reduce, text, speed, charset])

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {frame ? (
          <>
            {frame.shown}
            <span className={cn("text-muted-foreground", scrambledClassName)}>{frame.scrambled}</span>
          </>
        ) : (
          text
        )}
      </span>
    </span>
  )
}
