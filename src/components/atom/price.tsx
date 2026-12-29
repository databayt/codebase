import { cn } from "@/lib/utils"

export interface PriceProps {
  amount: number
  /** Previous amount, struck through. */
  compareAt?: number
  /** ISO 4217 code. */
  currency?: string
  /** BCP 47 locale; decides digits and the side of the symbol. */
  locale?: string
  /** Read before the previous amount by screen readers. */
  compareAtLabel?: string
  className?: string
}

/** Localized price, isolated so it keeps its order inside Arabic text. */
export function Price({
  amount,
  compareAt,
  currency = "USD",
  locale = "en",
  compareAtLabel = "Was",
  className,
}: PriceProps) {
  const format = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      // Whole amounts drop the ".00".
      ...(Number.isInteger(value) && { minimumFractionDigits: 0 }),
    })
      .formatToParts(value)
      // Isolated, or the "$" of "US$" jumps to its other side in Arabic.
      .map((part) => (part.type === "currency" ? `\u2068${part.value}\u2069` : part.value))
      .join("")

  return (
    <span className={cn("inline-flex items-baseline gap-2 whitespace-nowrap tabular-nums", className)}>
      <bdi>{format(amount)}</bdi>
      {compareAt !== undefined && compareAt > amount && (
        <s className="text-[0.8em] font-normal text-muted-foreground">
          <span className="sr-only">{compareAtLabel} </span>
          <bdi>{format(compareAt)}</bdi>
        </s>
      )}
    </span>
  )
}
