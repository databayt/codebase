"use client"

import * as React from "react"

import { AutoComplete, type AutoCompleteOption } from "@/components/atom/auto-complete"

const options: AutoCompleteOption[] = [
  { value: "khartoum", label: "Khartoum" },
  { value: "kigali", label: "Kigali" },
  { value: "nairobi", label: "Nairobi" },
  { value: "riyadh", label: "Riyadh" },
  { value: "lagos", label: "Lagos" },
]

export default function AutoCompleteDemo() {
  const [value, setValue] = React.useState<AutoCompleteOption>()

  return (
    <div className="w-full max-w-sm">
      <AutoComplete options={options} value={value} onValueChange={setValue} placeholder="Search a city..." />
    </div>
  )
}
