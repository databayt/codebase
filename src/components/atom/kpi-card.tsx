import * as React from "react"
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card"

export interface KpiCardProps {
  label: string
  value: React.ReactNode
  hint?: string
  /** Change text, e.g. "+12%". */
  change?: string
  trend?: "up" | "down"
  className?: string
}

/** One headline number with a label, an optional change and a hint. */
export function KpiCard({ label, value, hint, change, trend, className }: KpiCardProps) {
  const TrendIcon = trend === "down" ? TrendingDownIcon : TrendingUpIcon

  return (
    <Card size="sm" className={className}>
      <CardContent className="flex flex-col gap-1.5">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums group-data-[size=sm]/card:text-2xl">{value}</CardTitle>
        {(change || hint) && (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {change && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-medium text-foreground",
                  trend === "down" && "text-destructive"
                )}
              >
                {trend && <TrendIcon aria-hidden="true" className="size-3.5" />}
                <bdi>{change}</bdi>
              </span>
            )}
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
