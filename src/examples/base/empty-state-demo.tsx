"use client"

import { useParams } from "next/navigation"

import { EmptyState } from "@/components/atom/empty-state"
import { Button } from "@/components/ui/button"

export default function EmptyStateDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return ar ? (
    <EmptyState
      title="لا توجد نتائج"
      description="جرّب تغيير البحث أو عوامل التصفية."
      action={<Button variant="outline">مسح التصفية</Button>}
    />
  ) : (
    <EmptyState action={<Button variant="outline">Clear filters</Button>} />
  )
}
