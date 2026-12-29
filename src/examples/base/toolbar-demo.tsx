"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { FilterIcon, PlusIcon } from "lucide-react"

import { SearchInput } from "@/components/atom/search-input"
import { Toolbar, ToolbarGroup, ToolbarSeparator } from "@/components/atom/toolbar"
import { ViewToggle, type ViewMode } from "@/components/atom/view-toggle"
import { Button } from "@/components/ui/button"

export default function ToolbarDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const [query, setQuery] = React.useState("")
  const [view, setView] = React.useState<ViewMode>("list")

  return (
    <Toolbar aria-label={ar ? "أدوات القائمة" : "List tools"}>
      <ToolbarGroup>
        <SearchInput
          value={query}
          onValueChange={setQuery}
          placeholder={ar ? "ابحث..." : "Search..."}
          className="w-48"
        />
        <Button variant="outline">
          <FilterIcon />
          {ar ? "تصفية" : "Filter"}
        </Button>
        <ToolbarSeparator />
        <ViewToggle
          value={view}
          onValueChange={setView}
          labels={ar ? { group: "طريقة العرض", list: "قائمة", grid: "شبكة" } : undefined}
        />
      </ToolbarGroup>
      <ToolbarGroup align="end">
        <Button>
          <PlusIcon />
          {ar ? "إضافة" : "Add"}
        </Button>
      </ToolbarGroup>
    </Toolbar>
  )
}
