"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { ViewToggle, type ViewMode } from "@/components/atom/view-toggle"

export default function ViewToggleDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const [view, setView] = React.useState<ViewMode>("grid")
  const labels = ar ? { group: "طريقة العرض", list: "قائمة", grid: "شبكة" } : undefined

  return (
    <div className="flex flex-col items-center gap-4">
      <ViewToggle value={view} onValueChange={setView} labels={labels} />
      <ViewToggle value={view} onValueChange={setView} labels={labels} showLabels />
    </div>
  )
}
