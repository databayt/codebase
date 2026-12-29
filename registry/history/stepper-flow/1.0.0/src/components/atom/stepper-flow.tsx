import { CheckIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type StepStatus = "done" | "current" | "upcoming" | "blocked"

export type StepperFlowItem = {
  title: string
  description?: string
  status: StepStatus
}

const dots: Record<StepStatus, string> = {
  done: "bg-primary text-primary-foreground",
  current: "border-2 border-primary bg-background text-foreground ring-4 ring-primary/15",
  upcoming: "bg-muted text-muted-foreground",
  blocked: "bg-destructive text-white dark:text-background",
}

const defaultLabels: Record<StepStatus, string> = {
  done: "Done",
  current: "In progress",
  upcoming: "Upcoming",
  blocked: "Blocked",
}

export interface StepperFlowProps {
  steps: StepperFlowItem[]
  /** Status words for screen readers. */
  labels?: Partial<Record<StepStatus, string>>
  className?: string
}

/** Vertical list of steps with their status, joined by a line. */
export function StepperFlow({ steps, labels, className }: StepperFlowProps) {
  const t = { ...defaultLabels, ...labels }

  return (
    <ol className={cn("flex flex-col", className)}>
      {steps.map((step, i) => (
        <li
          key={i}
          aria-current={step.status === "current" ? "step" : undefined}
          className="group/step relative flex gap-4 pb-6 last:pb-0"
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute start-3 top-7 bottom-0 w-px -translate-x-1/2 bg-border group-last/step:hidden rtl:translate-x-1/2",
              step.status === "done" && "bg-primary"
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              "relative grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
              dots[step.status]
            )}
          >
            {step.status === "done" ? (
              <CheckIcon className="size-3.5" />
            ) : step.status === "blocked" ? (
              <XIcon className="size-3.5" />
            ) : (
              i + 1
            )}
          </span>
          <div className="flex flex-col gap-0.5">
            <p className={cn("text-sm leading-6 font-medium", step.status === "upcoming" && "text-muted-foreground")}>
              {step.title}
              <span className="sr-only"> ({t[step.status]})</span>
            </p>
            {step.description && <p className="text-sm text-muted-foreground">{step.description}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}
