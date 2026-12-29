"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { SearchInput } from "@/components/atom/search-input"

export default function SearchInputDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const [query, setQuery] = React.useState("")

  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <SearchInput
        value={query}
        onValueChange={setQuery}
        placeholder={ar ? "ابحث..." : "Search..."}
        clearLabel={ar ? "مسح البحث" : "Clear search"}
      />
      <p className="text-sm text-muted-foreground">
        {ar ? "البحث الحالي:" : "Searching for:"} <bdi>{query || "-"}</bdi>
      </p>
    </div>
  )
}
