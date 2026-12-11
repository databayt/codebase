"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export type CountdownDictionary = {
  label: string
  units: { days: string; hours: string; minutes: string; seconds: string }
}

function remaining(target: number) {
  const distance = Math.max(0, target - Date.now())
  return {
    days: Math.floor(distance / 86_400_000),
    hours: Math.floor((distance % 86_400_000) / 3_600_000),
    minutes: Math.floor((distance % 3_600_000) / 60_000),
    seconds: Math.floor((distance % 60_000) / 1000),
  }
}

/** Ticking days / hours / minutes / seconds until an ISO date. */
export function Countdown({
  target,
  dictionary,
  className,
}: {
  /** ISO 8601 date-time the countdown runs to. */
  target: string
  dictionary: CountdownDictionary
  className?: string
}) {
  const time = React.useMemo(() => new Date(target).getTime(), [target])
  // Null until mounted so server and client markup agree.
  const [left, setLeft] = React.useState<ReturnType<typeof remaining> | null>(
    null
  )

  React.useEffect(() => {
    setLeft(remaining(time))
    const timer = setInterval(() => setLeft(remaining(time)), 1000)
    return () => clearInterval(timer)
  }, [time])

  const cells = (["days", "hours", "minutes", "seconds"] as const).map(
    (unit) => ({
      unit,
      value: left ? String(left[unit]).padStart(2, "0") : "--",
    })
  )

  return (
    <div
      role="timer"
      aria-label={dictionary.label}
      className={cn("grid grid-cols-4 gap-2 md:gap-3", className)}
    >
      {cells.map(({ unit, value }) => (
        <div
          key={unit}
          className="flex flex-col items-center rounded-xl bg-foreground/5 px-2 py-2 md:px-3"
        >
          <span className="text-2xl font-bold tabular-nums" dir="ltr">
            {value}
          </span>
          <span className="text-xs text-muted-foreground">
            {dictionary.units[unit]}
          </span>
        </div>
      ))}
    </div>
  )
}
