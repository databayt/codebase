import * as React from "react"

import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"

/** Row of search, filters and actions above a list; wraps on small screens. */
export function Toolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="toolbar"
      className={cn("flex w-full flex-wrap items-center gap-2", className)}
      {...props}
    />
  )
}

export function ToolbarGroup({
  align = "start",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** "end" pushes the group to the far side. */
  align?: "start" | "end"
}) {
  return (
    <div
      data-slot="toolbar-group"
      className={cn("flex flex-wrap items-center gap-2", align === "end" && "ms-auto", className)}
      {...props}
    />
  )
}

export function ToolbarSeparator({ className }: { className?: string }) {
  return <Separator orientation="vertical" className={cn("h-5 self-center!", className)} />
}
