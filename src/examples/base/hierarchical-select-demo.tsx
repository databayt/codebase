"use client"

import { HierarchicalSelect, type HierarchicalSelectStep } from "@/components/atom/hierarchical-select"

const cities: Record<string, string[]> = {
  sudan: ["Khartoum", "Port Sudan"],
  rwanda: ["Kigali", "Huye"],
}

const steps: HierarchicalSelectStep[] = [
  {
    id: "country",
    title: "Country",
    placeholder: "Choose a country",
    getOptions: () => [
      { value: "sudan", label: "Sudan" },
      { value: "rwanda", label: "Rwanda" },
    ],
  },
  {
    id: "city",
    title: "City",
    placeholder: "Choose a city",
    getOptions: (prev) =>
      (cities[prev.country?.value] ?? []).map((c) => ({ value: c.toLowerCase(), label: c })),
  },
]

export default function HierarchicalSelectDemo() {
  return (
    <div className="w-full max-w-sm">
      <HierarchicalSelect steps={steps} />
    </div>
  )
}
