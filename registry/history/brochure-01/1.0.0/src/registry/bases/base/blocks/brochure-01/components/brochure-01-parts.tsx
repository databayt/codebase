import * as React from "react"

import { cn } from "@/lib/utils"

const tones = {
  strong: "bg-foreground text-background",
  brand: "bg-primary text-primary-foreground",
  soft: "bg-muted text-foreground",
}

export type Brochure01Tone = keyof typeof tones

export function Brochure01Tile({
  tone = "soft",
  className,
  ...props
}: React.ComponentProps<"div"> & { tone?: Brochure01Tone }) {
  return (
    <div
      className={cn("rounded-[4mm] p-[4mm]", tones[tone], className)}
      {...props}
    />
  )
}

/** Headline whose closing word carries a bar (a bar, so it never clashes with Arabic dots). */
export function Brochure01Heading({
  text,
  accent,
  className,
}: {
  text: string
  accent?: string
  className?: string
}) {
  return (
    <h2
      className={cn(
        "font-heading text-[18pt] leading-[1.35] font-black",
        className
      )}
    >
      {text}{" "}
      {accent && (
        <span className="inline-block border-b-[1mm] border-current">
          {accent}
        </span>
      )}
    </h2>
  )
}

/**
 * A third of a sheet. Stacked at full width on narrow screens; in the sheet and
 * in print it takes its folded width in millimetres.
 */
export function Brochure01Panel({
  narrow,
  className,
  ...props
}: React.ComponentProps<"section"> & { narrow?: boolean }) {
  return (
    <section
      className={cn(
        "flex w-full shrink-0 flex-col gap-[3.5mm] overflow-hidden p-[7mm] text-[10pt] leading-[1.55] @3xl:h-full print:h-full",
        narrow ? "@3xl:w-[97mm] print:w-[97mm]" : "@3xl:w-[100mm] print:w-[100mm]",
        className
      )}
      {...props}
    />
  )
}

/** A 297 x 210 mm sheet of three panels; `dir` mirrors their order. */
export function Brochure01Sheet({
  label,
  scale,
  folds,
  children,
}: {
  label: string
  scale: number
  folds: [number, number]
  children: React.ReactNode
}) {
  return (
    <div
      data-brochure-sheet=""
      role="group"
      aria-label={label}
      style={{ "--scale": scale } as React.CSSProperties}
      className="relative flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-lg @3xl:h-[209.5mm] @3xl:w-[297mm] @3xl:flex-row @3xl:rounded-none @3xl:[zoom:var(--scale)] print:h-[209.5mm] print:w-[297mm] print:flex-row print:rounded-none print:border-0 print:shadow-none"
    >
      {children}
      {folds.map((mm) => (
        <span
          key={mm}
          aria-hidden="true"
          style={{ insetInlineStart: `${mm}mm` }}
          className="pointer-events-none absolute inset-y-0 hidden border-s border-dashed border-foreground/30 @3xl:block print:hidden"
        />
      ))}
    </div>
  )
}
