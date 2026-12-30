"use client"

import { useParams } from "next/navigation"

import {
  DataExport,
  type ExportColumn,
} from "@/registry/bases/base/blocks/data-export/components/data-export"

type Order = { item: string; quantity: number; sent: boolean; date: Date }

const TEXT = {
  en: {
    title: "Recent orders",
    item: "Item",
    quantity: "Quantity",
    sent: "Sent",
    date: "Date",
    items: ["Notebook", "Desk lamp", "Water bottle"],
  },
  ar: {
    title: "أحدث الطلبات",
    item: "الصنف",
    quantity: "الكمية",
    sent: "أُرسل",
    date: "التاريخ",
    items: ["دفتر", "مصباح مكتب", "قارورة ماء"],
  },
}

export default function DataExportDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]

  const columns: ExportColumn<Order>[] = [
    { key: "item", header: t.item },
    { key: "quantity", header: t.quantity },
    { key: "sent", header: t.sent },
    { key: "date", header: t.date },
  ]

  // Stands in for a server action.
  async function load() {
    await new Promise((resolve) => setTimeout(resolve, 700))
    const rows: Order[] = Array.from({ length: 60 }, (_, i) => ({
      item: t.items[i % t.items.length],
      quantity: (i % 7) + 1,
      sent: i % 3 !== 0,
      date: new Date(2026, 0, i + 1),
    }))
    return { ok: true as const, rows }
  }

  return (
    <div className="flex min-h-48 justify-center p-6">
      <DataExport columns={columns} rows={load} fileName="orders" title={t.title} />
    </div>
  )
}
