"use client"

import * as React from "react"
import { Radio } from "@base-ui/react/radio"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { RadioGroup } from "@/components/ui/radio-group"
import type {
  Product01Color,
  Product01Dictionary,
  Product01Tone,
} from "@/registry/bases/base/blocks/product-01/components/product-01"

const swatches: Record<Product01Tone, string> = {
  stone: "bg-stone-500",
  emerald: "bg-emerald-700",
  sky: "bg-sky-700",
  amber: "bg-amber-600",
}

/** Colour swatches and size tiles, both as radio groups. */
export function Product01Options({
  dictionary,
  color,
  size,
  invalid,
  sizeGroupRef,
  onColorChange,
  onSizeChange,
}: {
  dictionary: Product01Dictionary
  color: Product01Color
  size: string | null
  invalid: boolean
  sizeGroupRef: React.Ref<HTMLDivElement>
  onColorChange: (id: string) => void
  onSizeChange: (size: string) => void
}) {
  const id = React.useId()

  return (
    <>
      <div>
        <p className="mb-2 text-sm">
          <span id={`${id}-color`} className="font-medium">
            {dictionary.colorLabel}
          </span>
          <span className="ms-2 text-muted-foreground">{color.name}</span>
        </p>
        <RadioGroup
          aria-labelledby={`${id}-color`}
          value={color.id}
          onValueChange={(value) => onColorChange(value as string)}
          className="flex flex-wrap gap-2"
        >
          {dictionary.colors.map((option) => (
            <Radio.Root
              key={option.id}
              value={option.id}
              aria-label={option.name}
              className="grid size-11 cursor-pointer place-items-center rounded-full border-2 border-transparent p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-foreground"
            >
              <span className={cn("grid size-full place-items-center rounded-full", swatches[option.tone])}>
                <Radio.Indicator>
                  <CheckIcon aria-hidden="true" className="size-4 text-white" />
                </Radio.Indicator>
              </span>
            </Radio.Root>
          ))}
        </RadioGroup>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-4 text-sm">
          <span id={`${id}-size`} className={cn("font-medium", invalid && "text-destructive")}>
            {dictionary.sizeLabel}
          </span>
          <a
            href={dictionary.sizeGuide.href}
            className="rounded-sm py-1 text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {dictionary.sizeGuide.label}
          </a>
        </div>
        <RadioGroup
          ref={sizeGroupRef}
          aria-labelledby={`${id}-size`}
          aria-describedby={invalid ? `${id}-error` : undefined}
          aria-invalid={invalid || undefined}
          value={size ?? ""}
          onValueChange={(value) => onSizeChange(value as string)}
          className={cn(
            "grid grid-cols-3 gap-2 rounded-lg",
            invalid && "ring-2 ring-destructive ring-offset-4 ring-offset-background"
          )}
        >
          {dictionary.sizes.map((option) => {
            const soldOut = color.soldOut.includes(option)
            return (
              <Radio.Root
                key={option}
                value={option}
                disabled={soldOut}
                aria-label={soldOut ? `${option} (${dictionary.soldOutLabel})` : option}
                className="grid h-11 cursor-pointer place-items-center rounded-md border text-sm font-medium outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:text-muted-foreground data-disabled:line-through data-disabled:hover:border-border"
              >
                <bdi>{option}</bdi>
              </Radio.Root>
            )
          })}
        </RadioGroup>
        {invalid && (
          <p id={`${id}-error`} role="alert" className="mt-4 text-sm text-destructive">
            {dictionary.sizeRequired}
          </p>
        )}
      </div>
    </>
  )
}
