"use client"

import * as React from "react"
import { StarIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const sizes = { sm: "size-3.5", md: "size-4", lg: "size-5" }

export interface StarRatingProps {
  /** Fractions are drawn, e.g. 4.3. */
  value: number
  /** Makes the stars clickable. */
  onValueChange?: (value: number) => void
  max?: number
  size?: keyof typeof sizes
  /** Number of reviews, shown after the stars. */
  count?: number
  /** Accessible name, e.g. (4.3, 5) => "4.3 out of 5". */
  getLabel?: (value: number, max: number) => string
  /** BCP 47 locale for the count. */
  locale?: string
  className?: string
}

/** Star row: read-only with partial stars, or a picker when `onValueChange` is given. */
export function StarRating({
  value,
  onValueChange,
  max = 5,
  size = "md",
  count,
  getLabel = (v, m) => `${v} out of ${m}`,
  locale = "en",
  className,
}: StarRatingProps) {
  const [hovered, setHovered] = React.useState<number | null>(null)
  const shown = hovered ?? value

  const star = (index: number) => {
    const fill = Math.min(1, Math.max(0, shown - index))
    return (
      <span className={cn("relative block", sizes[size])}>
        <StarIcon aria-hidden="true" className="size-full text-muted-foreground/40" />
        <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
          <StarIcon aria-hidden="true" className={cn("fill-current", sizes[size])} />
        </span>
      </span>
    )
  }

  const stars = Array.from({ length: max }, (_, i) => i)

  return (
    <div className={cn("inline-flex items-center gap-1 text-amber-500", className)}>
      {onValueChange ? (
        <div role="group" aria-label={getLabel(value, max)} className="flex" onMouseLeave={() => setHovered(null)}>
          {stars.map((i) => (
            <button
              key={i}
              type="button"
              aria-label={getLabel(i + 1, max)}
              aria-pressed={value === i + 1}
              onMouseEnter={() => setHovered(i + 1)}
              onClick={() => onValueChange(i + 1)}
              className="cursor-pointer rounded-sm p-0.5 transition-transform outline-none hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {star(i)}
            </button>
          ))}
        </div>
      ) : (
        <div role="img" aria-label={getLabel(value, max)} className="flex gap-0.5">
          {stars.map((i) => (
            <React.Fragment key={i}>{star(i)}</React.Fragment>
          ))}
        </div>
      )}
      {count !== undefined && (
        <span className="text-xs text-muted-foreground">({new Intl.NumberFormat(locale).format(count)})</span>
      )}
    </div>
  )
}
