import { TriangleAlert } from "lucide-react"

import { cn } from "@/lib/utils"

import type { ExpenseStrings } from "./dictionary"
import type { monthTotals } from "./expense"

type Props = ReturnType<typeof monthTotals> & {
  money: (minor: number) => string
  t: ExpenseStrings
}

// Stripes, so that going over is visible without telling colours apart.
const STRIPES = {
  backgroundImage:
    "repeating-linear-gradient(135deg, transparent 0 4px, var(--background) 4px 6px)",
}

export function CategoryTotals({ rows, total, money, t }: Props) {
  if (!rows.length) return null
  return (
    <ul aria-label={t.byCategory} data-slot="expense-totals" className="m-0 flex list-none flex-col gap-3 p-0">
      {rows.map(({ category, spent }) => {
        const budget = category.budget
        const over = budget !== undefined && spent > budget
        const part = budget !== undefined ? (budget ? spent / budget : spent ? 1 : 0) : total ? spent / total : 0
        return (
          <li key={category.id || "none"} className="m-0 flex flex-col gap-1 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="min-w-0 font-medium break-words">{category.name || t.uncategorised}</span>
              <span className="ms-auto">
                <bdi className="font-semibold">{money(spent)}</bdi>
                {budget !== undefined && (
                  <span className="text-muted-foreground"> {t.ofBudget.replace("{budget}", money(budget))}</span>
                )}
              </span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full", over ? "bg-destructive" : "bg-primary")}
                style={{ width: `${Math.min(part, 1) * 100}%`, ...(over ? STRIPES : null) }}
              />
            </div>
            <div className={cn("flex items-center gap-1 text-xs", over ? "font-medium text-destructive" : "text-muted-foreground")}>
              {over && <TriangleAlert className="size-3.5 shrink-0" aria-hidden />}
              {over
                ? t.over.replace("{amount}", money(spent - budget))
                : budget !== undefined
                  ? t.left.replace("{amount}", money(budget - spent))
                  : t.share.replace("{n}", String(Math.round(part * 100)))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
