"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"

type ConfettiOptions = Record<string, unknown>
type ConfettiFn = (options?: ConfettiOptions) => unknown

export type FireConfettiOptions = {
  /** Total particles across all bursts. */
  count?: number
  /** Vertical launch origin, 0 (top) to 1 (bottom). */
  originY?: number
}

/** Fire a five-burst confetti celebration. Loads canvas-confetti on demand. */
export async function fireConfetti({ count = 200, originY = 0.7 }: FireConfettiOptions = {}): Promise<void> {
  // @ts-ignore -- typed by @types/canvas-confetti when installed
  const mod = await import("canvas-confetti")
  const confetti = (mod.default ?? mod) as ConfettiFn

  const fire = (ratio: number, opts: ConfettiOptions = {}) =>
    confetti({ origin: { y: originY }, ...opts, particleCount: Math.floor(count * ratio) })

  fire(0.25, { spread: 26, startVelocity: 55 })
  fire(0.2, { spread: 60 })
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 })
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 })
  fire(0.1, { spread: 120, startVelocity: 45 })
}

export interface ConfettiButtonProps extends Omit<React.ComponentProps<typeof Button>, "onClick"> {
  options?: FireConfettiOptions
  onClick?: React.MouseEventHandler<HTMLButtonElement>
}

/** Button that fires confetti when clicked. */
export function ConfettiButton({ options, onClick, children = "Celebrate", ...props }: ConfettiButtonProps) {
  return (
    <Button
      {...props}
      onClick={(e) => {
        void fireConfetti(options)
        onClick?.(e)
      }}
    >
      {children}
    </Button>
  )
}
