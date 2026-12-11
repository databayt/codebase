"use client"

import * as React from "react"

import { MultiSelect, type MultiSelectOption } from "@/components/atom/multi-select"

const options: MultiSelectOption[] = [
  { value: "next", label: "Next.js" },
  { value: "react", label: "React" },
  { value: "tailwind", label: "Tailwind CSS" },
  { value: "prisma", label: "Prisma" },
  { value: "typescript", label: "TypeScript" },
]

export default function MultiSelectDemo() {
  const [value, setValue] = React.useState<MultiSelectOption[]>([options[0]])

  return (
    <div className="w-full max-w-sm">
      <MultiSelect options={options} value={value} onValueChange={setValue} placeholder="Pick technologies..." />
    </div>
  )
}
