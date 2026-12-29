import * as React from "react"
import { SearchXIcon } from "lucide-react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export interface EmptyStateProps {
  title?: string
  description?: string
  icon?: React.ReactNode
  /** Usually a button or a link. */
  action?: React.ReactNode
  className?: string
}

/** One-line empty state for lists and tables, built on the Empty primitives. */
export function EmptyState({
  title = "No items found",
  description = "Try adjusting your search or filters.",
  icon = <SearchXIcon />,
  action,
  className,
}: EmptyStateProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}
