import * as React from "react"

import { cn } from "@/lib/utils"

// Leaves along one branch: x, y, rotation. The other side is mirrored.
const leaves = [
  [33, 88, 62],
  [22, 77, 42],
  [14, 63, 22],
  [11, 47, 4],
  [14, 31, -16],
  [22, 17, -36],
] as const

function Laurel({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 100" fill="currentColor" aria-hidden="true" className={cn("h-[1.4em] w-auto", className)}>
      <path d="M42 95C20 86 10 62 26 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {leaves.map(([x, y, angle]) => (
        <ellipse key={y} cx={x} cy={y} rx="4.5" ry="9.5" transform={`rotate(${-angle} ${x} ${y})`} />
      ))}
    </svg>
  )
}

export interface LaurelRatingProps {
  /** The number between the branches, e.g. "4.9". */
  value: React.ReactNode
  title?: string
  description?: string
  className?: string
}

/** Large score framed by a laurel wreath, for a top-rated item. */
export function LaurelRating({ value, title, description, className }: LaurelRatingProps) {
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      {/* The wreath is symmetric, so its halves keep their sides in RTL. */}
      <div dir="ltr" className="flex items-center gap-1 text-6xl font-semibold tracking-tight tabular-nums">
        <Laurel />
        <span>{value}</span>
        <Laurel className="-scale-x-100" />
      </div>
      {title && <p className="mt-3 text-lg font-semibold">{title}</p>}
      {description && <p className="mt-1 max-w-xs text-sm text-balance text-muted-foreground">{description}</p>}
    </div>
  )
}
