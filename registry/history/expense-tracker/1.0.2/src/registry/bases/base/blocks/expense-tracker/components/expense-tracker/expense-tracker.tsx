"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ChevronLeft, ChevronRight, Paperclip, Pencil, Plus, Search, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { CategoryTotals } from "./category-totals"
import { EXPENSE_DICTIONARY, type ExpenseLang, type ExpenseStrings } from "./dictionary"
import {
  currencyDigits,
  fold,
  formatDay,
  formatMoney,
  formatMonth,
  monthTotals,
  safeLink,
  shiftMonth,
  todayIn,
  type Expense,
  type ExpenseCategory,
} from "./expense"
import {
  ExpenseDialog,
  selectClass,
  type ExpenseRequest,
  type SaveResult,
  type UploadResult,
} from "./expense-dialog"
import { useExpenses } from "./use-expenses"
import { useKeepFocus } from "./use-keep-focus"

export type DeleteResult = { ok: true } | { ok: false; error?: string }

export type ExpenseTrackerProps = {
  expenses: Expense[]
  categories: ExpenseCategory[]
  /** ISO 4217 code. */
  currency: string
  /** IANA name. Decides which month and day it is now. */
  timeZone: string
  onSave: (request: ExpenseRequest) => Promise<SaveResult>
  onDelete: (id: string) => Promise<DeleteResult>
  /** Stores a receipt file. Left out, there is no file field. */
  onUpload?: (file: File) => Promise<UploadResult>
  /** Told the month on screen, as YYYY-MM, when the user changes it. */
  onMonthChange?: (month: string) => void
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ExpenseLang
  strings?: Partial<ExpenseStrings>
  className?: string
}

const never = () => () => {}

export function ExpenseTracker({
  expenses,
  categories,
  currency,
  timeZone,
  onSave,
  onDelete,
  onUpload,
  onMonthChange,
  lang,
  strings,
  className,
}: ExpenseTrackerProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...EXPENSE_DICTIONARY[locale], ...strings }
  const money = (minor: number) => formatMoney(minor, currency, locale)

  // Empty while rendering on the server, where "now" may be another day.
  const today = React.useSyncExternalStore(never, () => todayIn(timeZone), () => "")
  const [picked, setPicked] = React.useState("")
  const month = picked || today.slice(0, 7)
  const store = useExpenses(expenses)
  const [query, setQuery] = React.useState("")
  const [filter, setFilter] = React.useState("")
  const [editing, setEditing] = React.useState<{ expense?: Expense } | null>(null)
  const [confirming, setConfirming] = React.useState("")
  const [removing, setRemoving] = React.useState<string[]>([])
  useKeepFocus(removing.length > 0)
  const [failed, setFailed] = React.useState<{ id: string; error: string } | null>(null)
  const [notice, setNotice] = React.useState("")
  const deleting = React.useRef(new Set<string>())
  const addButton = React.useRef<HTMLButtonElement>(null)
  const list = React.useRef<HTMLUListElement>(null)

  // A question about an expense that left the list is closed, never passed on.
  if (confirming && !store.list.some((expense) => expense.id === confirming)) setConfirming("")

  const names = new Map(categories.map((category) => [category.id, category.name]))
  const nameOf = (expense: Expense) => names.get(expense.categoryId) ?? t.uncategorised
  const inMonth = store.list
    .filter((expense) => expense.date.slice(0, 7) === month)
    .sort((a, b) => b.date.localeCompare(a.date))
  const words = fold(query).split(" ").filter(Boolean)
  const chosen = names.has(filter) ? filter : ""
  const shown = inMonth.filter((expense) => {
    if (chosen && expense.categoryId !== chosen) return false
    const text = fold(`${expense.note} ${nameOf(expense)}`)
    return words.every((word) => text.includes(word))
  })
  const totals = monthTotals(store.list, categories, month)

  function go(to: string) {
    setPicked(to)
    setConfirming("")
    setFailed(null)
    onMonthChange?.(to)
  }

  const rowButton = (id: string, action: string) =>
    list.current?.querySelector<HTMLElement>(`[data-${action}="${CSS.escape(id)}"]`)

  async function remove(id: string) {
    if (deleting.current.has(id)) return
    deleting.current.add(id)
    setRemoving([...deleting.current])
    setFailed(null)
    setNotice("")
    let result: DeleteResult
    try {
      result = await onDelete(id)
    } catch {
      result = { ok: false }
    }
    deleting.current.delete(id)
    setRemoving([...deleting.current])
    setConfirming((now) => (now === id ? "" : now))
    if (!result.ok) {
      setFailed({ id, error: result.error ?? t.removeFailed })
      return setTimeout(() => rowButton(id, "remove")?.focus())
    }
    store.removed(id)
    setNotice(t.removed)
    addButton.current?.focus()
  }

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="expense-tracker"
      aria-busy={!today}
      className={cn("flex w-full flex-col gap-5 p-4 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="me-auto text-lg font-semibold">{t.title}</div>
        <Button type="button" variant="outline" className="size-11" disabled={!today} aria-label={t.previous} onClick={() => go(shiftMonth(month, -1))}>
          <ChevronLeft className="rtl:rotate-180" aria-hidden />
        </Button>
        <div role="status" data-slot="expense-month" className="min-w-32 text-center text-sm font-medium">
          {month ? formatMonth(month, locale) : t.loading}
        </div>
        <Button type="button" variant="outline" className="size-11" disabled={!today} aria-label={t.next} onClick={() => go(shiftMonth(month, 1))}>
          <ChevronRight className="rtl:rotate-180" aria-hidden />
        </Button>
        {!!today && month !== today.slice(0, 7) && (
          <Button type="button" variant="ghost" className="h-11" onClick={() => go(today.slice(0, 7))}>
            {t.today}
          </Button>
        )}
      </div>

      {!!today && (
        <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4 self-start rounded-xl border bg-card p-4">
            <div>
              <div className="text-sm text-muted-foreground">{t.spent}</div>
              <bdi data-slot="expense-total" className="text-3xl font-bold break-all">
                {money(totals.total)}
              </bdi>
            </div>
            <CategoryTotals {...totals} money={money} t={t} />
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-48 flex-1">
                <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" aria-hidden />
                <Input type="search" className="h-11 ps-9" value={query} placeholder={t.search} aria-label={t.search} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <select aria-label={t.filter} className={selectClass} value={chosen} onChange={(e) => setFilter(e.target.value)}>
                <option value="">{t.allCategories}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <Button
                ref={addButton}
                type="button"
                className="h-11"
                onClick={() => {
                  setNotice("")
                  setEditing({})
                }}
              >
                <Plus aria-hidden />
                {t.add}
              </Button>
            </div>
            <span role="status" className="sr-only">
              {notice}
            </span>

            {shown.length === 0 ? (
              <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                {inMonth.length ? t.noMatch : t.empty}
              </div>
            ) : null}
            <ul ref={list} className="m-0 flex list-none flex-col gap-2 p-0">
              {shown.map((expense) => {
                const name = expense.note || nameOf(expense)
                const link = expense.receipt && safeLink(expense.receipt.url)
                const busy = removing.includes(expense.id)
                const icon = "size-11"
                return (
                  <li key={expense.id} data-slot="expense-row" className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-card p-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium break-words">{name}</div>
                        <div className="text-xs text-muted-foreground">
                          <bdi>{formatDay(expense.date, locale)}</bdi> · {nameOf(expense)}
                        </div>
                      </div>
                      <bdi className="shrink-0 font-semibold">{money(expense.amount)}</bdi>
                    {confirming === expense.id ? (
                      <div role="group" aria-label={t.confirmRemove} className="flex w-full flex-wrap items-center justify-end gap-2">
                        <span className="me-auto text-sm font-medium">{busy ? t.removing : t.confirmRemove}</span>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11"
                          disabled={busy}
                          data-keep={expense.id}
                          onClick={() => {
                            setConfirming("")
                            setTimeout(() => rowButton(expense.id, "remove")?.focus())
                          }}
                        >
                          {t.no}
                        </Button>
                        <Button type="button" variant="destructive" className="h-11" disabled={busy} data-yes={expense.id} onClick={() => remove(expense.id)}>
                          {t.yes}
                        </Button>
                      </div>
                    ) : (
                      <div className="ms-auto flex items-center gap-1 max-sm:w-full max-sm:justify-end">
                        {link && (
                          <a href={link} target="_blank" rel="noopener noreferrer" aria-label={t.view} className="grid size-11 place-items-center max-sm:me-auto rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                            <Paperclip className="size-4" aria-hidden />
                          </a>
                        )}
                        <Button type="button" variant="ghost" className={icon} disabled={busy} data-edit={expense.id} aria-label={t.edit.replace("{name}", name)} onClick={() => setEditing({ expense })}>
                          <Pencil aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className={icon}
                          disabled={busy}
                          data-remove={expense.id}
                          aria-label={t.remove.replace("{name}", name)}
                          onClick={() => {
                            setConfirming(expense.id)
                            setFailed(null)
                            setTimeout(() => rowButton(expense.id, "keep")?.focus())
                          }}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    )}
                    {failed?.id === expense.id && (
                      <div role="alert" className="w-full text-sm text-destructive">
                        {failed.error}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}

      {editing && (
        <ExpenseDialog
          expense={editing.expense}
          gone={!!editing.expense && !store.list.some((e) => e.id === editing.expense?.id)}
          date={month === today.slice(0, 7) ? today : `${month}-01`}
          categories={categories}
          places={currencyDigits(currency)}
          lang={locale}
          t={t}
          onSave={onSave}
          onUpload={onUpload}
          onClose={() => setEditing(null)}
          onSaved={(expense) => {
            store.saved(expense)
            setEditing(null)
            setNotice(t.saved)
            // Show the month it landed in, or the user would think it was lost.
            if (expense.date.slice(0, 7) !== month) go(expense.date.slice(0, 7))
          }}
        />
      )}
    </div>
  )
}
