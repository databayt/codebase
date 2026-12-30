import * as React from "react"
import { AlertCircle, Check, LoaderCircle } from "lucide-react"

import { cn } from "@/lib/utils"

/** One cell's field and the sign of its save. */
export function MarkInput({
  state,
  className,
  ...props
}: React.ComponentProps<"input"> & { state?: "saving" | "saved" | "failed" }) {
  const Icon = state === "saving" ? LoaderCircle : state === "saved" ? Check : state === "failed" ? AlertCircle : null
  return (
    <span data-state={state} className="relative flex items-center">
      <input
        type="text"
        autoComplete="off"
        maxLength={12}
        dir="auto"
        className={cn(
          "h-10 w-full min-w-20 rounded-md border border-transparent bg-transparent px-6 text-center text-base tabular-nums outline-none hover:border-input focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm",
          className
        )}
        {...props}
      />
      {Icon && (
        <Icon
          aria-hidden
          className={cn(
            "pointer-events-none absolute end-1.5 size-3.5 text-muted-foreground",
            state === "saving" && "motion-safe:animate-spin",
            state === "failed" && "text-destructive"
          )}
        />
      )}
    </span>
  )
}
