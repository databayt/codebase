"use client"

import * as React from "react"
import { PauseIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { Hero10Profile } from "@/registry/bases/base/blocks/hero-10/components/hero-10"

// Shipped with the component so it needs nothing in the app's global CSS.
const keyframes = `@keyframes hero-10-drift { to { transform: translateY(-50%) } }`

const tones = [
  "text-amber-600",
  "text-emerald-600",
  "text-sky-600",
  "text-rose-500",
  "text-violet-500",
  "text-teal-600",
]

function Avatar({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn("size-12 shrink-0 rounded-full", tones[index % tones.length])}
    >
      <rect width="48" height="48" fill="currentColor" opacity="0.2" />
      {index % 2 === 0 && <circle cx="24" cy="18" r="12" fill="currentColor" opacity="0.45" />}
      <circle cx="24" cy="21" r="8.5" fill="currentColor" />
      <path d="M8 48c1-11 8-16 16-16s15 5 16 16Z" fill="currentColor" />
      {index % 3 === 0 && <path d="M15 17q9-12 18 0-9-4-18 0Z" fill="currentColor" />}
    </svg>
  )
}

/** Two endless columns: beside the copy on wide screens, under it otherwise. */
export function Hero10Showcase({
  label,
  pause,
  profiles,
}: {
  label: string
  pause: string
  profiles: Hero10Profile[]
}) {
  const [paused, setPaused] = React.useState(false)
  const half = Math.ceil(profiles.length / 2)

  return (
    <>
      <style href="hero-10-drift" precedence="default">
        {keyframes}
      </style>
      {[profiles.slice(0, half), profiles.slice(half)].map((column, side) => (
        <div
          key={side}
          className={cn(
            "h-80 overflow-hidden [mask-image:linear-gradient(transparent,black_15%,black_85%,transparent)] lg:row-start-1 lg:h-[36rem]",
            side === 0 ? "lg:col-start-1" : "lg:col-start-3"
          )}
        >
          <div
            className="motion-safe:animate-[hero-10-drift_30s_linear_infinite] hover:[animation-play-state:paused]"
            style={{
              animationDirection: side ? "reverse" : undefined,
              animationPlayState: paused ? "paused" : undefined,
            }}
          >
            {/* The second copy closes the loop and is hidden from assistive tech. */}
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                aria-label={copy ? undefined : label}
                aria-hidden={copy ? true : undefined}
                className={cn("space-y-3 pb-3", copy && "motion-reduce:hidden")}
              >
                {column.map((profile, i) => (
                  <li
                    key={profile.role}
                    className="rounded-2xl border bg-card p-4 text-card-foreground shadow-sm"
                  >
                    <Avatar index={side * half + i} />
                    <p className="mt-3 text-sm font-semibold">{profile.role}</p>
                    <p className="text-sm text-muted-foreground">{profile.offer}</p>
                    <p className="mt-3 w-fit rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                      {profile.tag}
                    </p>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
      <div className="col-span-2 flex justify-center pb-4 motion-reduce:hidden lg:col-span-3">
        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
          aria-pressed={paused}
          onClick={() => setPaused(!paused)}
        >
          <PauseIcon aria-hidden="true" />
          {pause}
        </Button>
      </div>
    </>
  )
}
