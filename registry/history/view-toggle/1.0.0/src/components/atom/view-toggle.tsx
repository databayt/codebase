"use client"

import { LayoutGridIcon, ListIcon } from "lucide-react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export type ViewMode = "list" | "grid"

export interface ViewToggleProps {
  value: ViewMode
  onValueChange: (value: ViewMode) => void
  labels?: { group?: string; list?: string; grid?: string }
  /** Show the words beside the icons. */
  showLabels?: boolean
  className?: string
}

/** Segmented switch between a list and a grid. */
export function ViewToggle({ value, onValueChange, labels, showLabels = false, className }: ViewToggleProps) {
  const views = [
    { mode: "list", label: labels?.list ?? "List", Icon: ListIcon },
    { mode: "grid", label: labels?.grid ?? "Grid", Icon: LayoutGridIcon },
  ] as const

  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      aria-label={labels?.group ?? "View"}
      value={[value]}
      // Pressing the active item reports an empty list; one view always stays on.
      onValueChange={(next) => next[0] && onValueChange(next[0] as ViewMode)}
      className={className}
    >
      {views.map(({ mode, label, Icon }) => (
        <ToggleGroupItem key={mode} value={mode} aria-label={label}>
          <Icon />
          {showLabels && label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
