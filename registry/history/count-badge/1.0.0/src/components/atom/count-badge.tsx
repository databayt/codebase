import * as React from "react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

export interface CountBadgeProps {
  count: number
  /** Past this the badge shows "99+". */
  max?: number
  /** The icon the count rides on. */
  children?: React.ReactNode
  className?: string
}

/** Unread count on the corner of an icon; renders the icon alone at zero. */
export function CountBadge({ count, max = 99, children, className }: CountBadgeProps) {
  return (
    <span className="relative inline-flex">
      {children}
      {count > 0 && (
        <Badge
          variant="destructive"
          className={cn(
            "pointer-events-none absolute -end-2 -top-2 h-4 min-w-4 animate-in justify-center bg-destructive px-1 dark:bg-destructive text-[10px] leading-none font-semibold text-white tabular-nums dark:text-background duration-200 fade-in-0 zoom-in-0",
            className
          )}
        >
          <bdi dir="ltr">{count > max ? `${max}+` : count}</bdi>
        </Badge>
      )}
    </span>
  )
}
