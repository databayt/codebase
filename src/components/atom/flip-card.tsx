"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface FlipCardProps {
  /** Phrasing content only: both faces live inside a button. */
  front: React.ReactNode
  back: React.ReactNode
  frontClassName?: string
  backClassName?: string
  className?: string
}

/**
 * Card that turns over on hover, tap, Enter or Space. Both faces share one
 * grid cell, so it is as tall as the taller one. Reduced motion crossfades.
 */
export function FlipCard({ front, back, frontClassName, backClassName, className }: FlipCardProps) {
  const [flipped, setFlipped] = React.useState(false)
  const face =
    "col-start-1 row-start-1 flex flex-col rounded-xl p-6 backface-hidden motion-reduce:backface-visible motion-reduce:transition-opacity"

  return (
    <button
      type="button"
      aria-pressed={flipped}
      data-flipped={flipped || undefined}
      onClick={() => setFlipped((value) => !value)}
      onBlur={() => setFlipped(false)}
      className={cn(
        "group/flip block min-h-64 w-full cursor-pointer rounded-xl text-start outline-none perspective-distant focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className
      )}
    >
      <span className="grid min-h-[inherit] transition-transform duration-700 ease-in-out transform-3d group-hover/flip:rotate-y-180 group-data-flipped/flip:rotate-y-180 motion-reduce:transform-none motion-reduce:transition-none">
        <span
          className={cn(
            face,
            "border bg-card text-card-foreground motion-reduce:group-hover/flip:opacity-0 motion-reduce:group-data-flipped/flip:opacity-0",
            frontClassName
          )}
        >
          {front}
        </span>
        <span
          className={cn(
            face,
            "rotate-y-180 justify-center bg-primary text-primary-foreground motion-reduce:rotate-y-0 motion-reduce:opacity-0 motion-reduce:group-hover/flip:opacity-100 motion-reduce:group-data-flipped/flip:opacity-100",
            backClassName
          )}
        >
          {back}
        </span>
      </span>
    </button>
  )
}
