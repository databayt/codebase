"use client"

import * as React from "react"
import { MinusIcon, PlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"

export interface NumberStepperProps {
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  /** Accessible name of the field. */
  label?: string
  decrementLabel?: string
  incrementLabel?: string
  className?: string
}

/** Number field with minus and plus buttons; typed values are clamped on blur. */
export function NumberStepper({
  value,
  onValueChange,
  min = 0,
  max = 999,
  step = 1,
  disabled,
  label = "Quantity",
  decrementLabel = "Decrease",
  incrementLabel = "Increase",
  className,
}: NumberStepperProps) {
  // Held while typing, so the field can be empty or out of range for a moment.
  const [draft, setDraft] = React.useState<string | null>(null)
  const clamp = (n: number) => Math.min(max, Math.max(min, n))

  const commit = () => {
    if (draft === null) return
    const parsed = Number(draft)
    if (draft.trim() !== "" && Number.isFinite(parsed)) onValueChange(clamp(parsed))
    setDraft(null)
  }

  return (
    <ButtonGroup className={className}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={decrementLabel}
        disabled={disabled || value <= min}
        onClick={() => onValueChange(clamp(value - step))}
      >
        <MinusIcon />
      </Button>
      <Input
        inputMode="numeric"
        aria-label={label}
        disabled={disabled}
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit()
        }}
        className="w-14 text-center tabular-nums"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={incrementLabel}
        disabled={disabled || value >= max}
        onClick={() => onValueChange(clamp(value + step))}
      >
        <PlusIcon />
      </Button>
    </ButtonGroup>
  )
}
