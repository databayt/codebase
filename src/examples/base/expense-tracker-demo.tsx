"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  ExpenseTracker,
  type Expense,
  type SaveResult,
  type UploadResult,
} from "@/registry/bases/base/blocks/expense-tracker/components/expense-tracker"

const TEXT = {
  en: {
    categories: ["Rent", "Supplies", "Travel", "Utilities"],
    notes: ["Workshop rent", "Paper and ink", "Train to the trade fair", "Electricity", "Brushes"],
  },
  ar: {
    categories: ["الإيجار", "المستلزمات", "التنقل", "المرافق"],
    notes: ["إيجار الورشة", "ورق وحبر", "القطار إلى المعرض", "الكهرباء", "فرش طلاء"],
  },
}
const IDS = ["rent", "supplies", "travel", "utilities"]
const BUDGETS = [90000, 20000, 15000, undefined]
const SEED = [
  [0, 85000, 1],
  [1, 14350, 4],
  [2, 6200, 9],
  [3, 7840, 12],
  [1, 8900, 15],
]

// These stand in for server actions.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

async function save(request: { id?: string; idempotencyKey: string }): Promise<SaveResult> {
  await wait()
  return { ok: true, id: request.id ?? request.idempotencyKey }
}
async function remove() {
  await wait()
  return { ok: true as const }
}
async function upload(file: File): Promise<UploadResult> {
  await wait()
  return { ok: true, url: `/receipts/${encodeURIComponent(file.name)}` }
}

const never = () => () => {}

export default function ExpenseTrackerDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  // The sample sits in the current month, which only the browser knows.
  const month = React.useSyncExternalStore(never, () => new Date().toISOString().slice(0, 7), () => "")

  const expenses: Expense[] = month
    ? SEED.map(([category, amount, day], i) => ({
        id: `expense-${i}`,
        amount,
        categoryId: IDS[category],
        date: `${month}-${String(day).padStart(2, "0")}`,
        note: t.notes[i],
      }))
    : []

  return (
    <ExpenseTracker
      expenses={expenses}
      categories={IDS.map((id, i) => ({ id, name: t.categories[i], budget: BUDGETS[i] }))}
      currency="USD"
      timeZone="UTC"
      onSave={save}
      onDelete={remove}
      onUpload={upload}
    />
  )
}
