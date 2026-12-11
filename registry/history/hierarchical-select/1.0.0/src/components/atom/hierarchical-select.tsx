"use client"

import * as React from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronLeftIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { AutoComplete, type AutoCompleteOption } from "@/components/atom/auto-complete"

export type HierarchicalSelectOption = AutoCompleteOption

export type HierarchicalSelectStep = {
  id: string
  title: string
  placeholder?: string
  emptyMessage?: string
  /** Options for this step, derived from the selections of earlier steps. */
  getOptions: (previous: Record<string, HierarchicalSelectOption>) => HierarchicalSelectOption[]
}

export interface HierarchicalSelectProps {
  steps: HierarchicalSelectStep[]
  onComplete?: (selections: Record<string, HierarchicalSelectOption>) => void
  /** Delay (ms) between picking an option and moving to the next step. */
  transitionDelay?: number
  backLabel?: string
  className?: string
}

/** Stepped select: each choice narrows the options of the next step. */
export function HierarchicalSelect({
  steps,
  onComplete,
  transitionDelay = 300,
  backLabel = "Back",
  className,
}: HierarchicalSelectProps) {
  const [index, setIndex] = React.useState(0)
  const [selections, setSelections] = React.useState<Record<string, HierarchicalSelectOption>>({})
  const step = steps[index]

  const options = React.useMemo(() => step?.getOptions(selections) ?? [], [step, selections])

  const handleSelect = (option: HierarchicalSelectOption) => {
    if (!step) return
    const next = { ...selections, [step.id]: option }
    setSelections(next)
    if (index < steps.length - 1) {
      setTimeout(() => setIndex((i) => i + 1), transitionDelay)
    } else {
      onComplete?.(next)
    }
  }

  if (!step) return null

  return (
    <div className={cn("relative h-16 w-full", className)}>
      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="absolute inset-0 flex flex-col gap-1"
        >
          <div className="flex items-center gap-1">
            {index > 0 && (
              <button
                type="button"
                aria-label={backLabel}
                onClick={() => setIndex((i) => i - 1)}
                className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <ChevronLeftIcon className="size-3.5 rtl:rotate-180" />
              </button>
            )}
            <span className="text-sm font-medium">{step.title}</span>
          </div>
          <AutoComplete
            options={options}
            value={selections[step.id]}
            onValueChange={handleSelect}
            placeholder={step.placeholder}
            emptyMessage={step.emptyMessage}
            autoFocus={index > 0}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
