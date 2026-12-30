"use client"

import * as React from "react"

import type { Expense } from "./expense"

type Local = { seen: string; saved: Expense[]; removed: string[] }

/** The app's expenses, plus answered changes until the app's own list changes. */
export function useExpenses(expenses: Expense[]) {
  const seen = JSON.stringify(expenses)
  const [local, setLocal] = React.useState<Local>({ seen, saved: [], removed: [] })
  if (local.seen !== seen) setLocal({ seen, saved: [], removed: [] })

  const byId = new Map(expenses.map((expense) => [expense.id, expense]))
  for (const expense of local.saved) byId.set(expense.id, expense)
  for (const id of local.removed) byId.delete(id)

  return {
    list: [...byId.values()],
    // Called from the render that sent it, so `expenses` is the list as it was
    // then. If the app's copy has changed since, the app's copy stays.
    saved: (expense: Expense) =>
      setLocal((now) => {
        const before = expenses.find((e) => e.id === expense.id)
        const after = (JSON.parse(now.seen) as Expense[]).find((e) => e.id === expense.id)
        if (after && JSON.stringify(after) !== JSON.stringify(before)) return now
        return {
          ...now,
          saved: [...now.saved.filter((e) => e.id !== expense.id), expense],
          removed: now.removed.filter((id) => id !== expense.id),
        }
      }),
    removed: (id: string) => setLocal((now) => ({ ...now, removed: [...now.removed, id] })),
  }
}
