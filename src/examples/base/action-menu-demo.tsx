"use client"

import { useParams } from "next/navigation"
import { CopyIcon, EyeIcon, PencilIcon, TrashIcon } from "lucide-react"

import { ActionMenu, ActionMenuItem } from "@/components/atom/action-menu"
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu"

export default function ActionMenuDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <div className="flex w-full max-w-xs items-center justify-between rounded-lg border px-4 py-2">
      <span className="text-sm font-medium">{ar ? "تقرير الربع الأول" : "First quarter report"}</span>
      <ActionMenu label={ar ? "فتح القائمة" : "Open menu"}>
        <ActionMenuItem icon={EyeIcon} label={ar ? "عرض" : "View"} href="#view" />
        <ActionMenuItem icon={PencilIcon} label={ar ? "تعديل" : "Edit"} />
        <ActionMenuItem icon={CopyIcon} label={ar ? "نسخ" : "Duplicate"} />
        <DropdownMenuSeparator />
        <ActionMenuItem icon={TrashIcon} label={ar ? "حذف" : "Delete"} variant="destructive" />
      </ActionMenu>
    </div>
  )
}
