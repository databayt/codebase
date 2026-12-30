"use client"

import { ArrowLeftRight } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import type { PipelineStage } from "./use-pipeline-moves"

type Props = {
  cardId: string
  label: string
  heading: string
  targets: PipelineStage[]
  dir: "ltr" | "rtl"
  onPick: (stageId: string) => void
}

export function MoveMenu({ cardId, label, heading, targets, dir, onPick }: Props) {
  if (!targets.length) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-move={cardId}
        aria-label={label}
        className="grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeftRight className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto max-w-64 min-w-44">
        {/* Here, not on the content: Radix menus take no `dir` there. */}
        <DropdownMenuGroup dir={dir}>
          <DropdownMenuLabel>{heading}</DropdownMenuLabel>
          {targets.map((stage) => (
            <DropdownMenuItem key={stage.id} className="min-h-10" onClick={() => onPick(stage.id)}>
              {stage.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
