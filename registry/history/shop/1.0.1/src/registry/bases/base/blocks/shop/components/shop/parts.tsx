"use client"

import { ImageIcon, Minus, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { ShopStrings } from "./dictionary"

export function Picture({ src, className }: { src?: string; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={cn("rounded-lg bg-muted object-cover", className)} />
  ) : (
    <span className={cn("flex items-center justify-center rounded-lg bg-muted text-muted-foreground", className)}>
      <ImageIcon className="size-6" aria-hidden />
    </span>
  )
}

export function Stepper({
  value,
  max,
  name,
  t,
  onChange,
}: {
  value: number
  max: number
  name: string
  t: ShopStrings
  onChange: (value: number) => void
}) {
  return (
    <div role="group" aria-label={`${t.quantity}: ${name}`} className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        className="size-11"
        disabled={value <= 1}
        aria-label={t.decrease.replace("{name}", name)}
        onClick={() => onChange(value - 1)}
      >
        <Minus aria-hidden />
      </Button>
      <span className="min-w-9 text-center font-medium tabular-nums">{value}</span>
      <Button
        type="button"
        variant="outline"
        className="size-11"
        disabled={value >= max}
        aria-label={t.increase.replace("{name}", name)}
        onClick={() => onChange(value + 1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  )
}
