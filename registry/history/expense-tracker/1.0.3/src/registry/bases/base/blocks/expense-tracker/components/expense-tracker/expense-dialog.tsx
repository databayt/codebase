"use client"

import * as React from "react"
import { Paperclip, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import type { ExpenseLang, ExpenseStrings } from "./dictionary"
import {
  amountText,
  MAX_FILE_BYTES,
  newKey,
  parseAmount,
  safeLink,
  type Expense,
  type ExpenseCategory,
  type Receipt,
} from "./expense"
import { useKeepFocus } from "./use-keep-focus"

export type ExpenseRequest = Omit<Expense, "id"> & {
  /** Left out for a new expense. */
  id?: string
  /** The same on every retry of the same content. */
  idempotencyKey: string
}
export type SaveResult = { ok: true; id: string } | { ok: false; error?: string }
export type UploadResult = { ok: true; url: string } | { ok: false; error?: string }

type Props = {
  /** The expense being edited; left out for a new one. */
  expense?: Expense
  /** True once an edited expense is no longer in the list. */
  gone: boolean
  date: string
  categories: ExpenseCategory[]
  places: number
  lang: ExpenseLang
  t: ExpenseStrings
  onSave: (request: ExpenseRequest) => Promise<SaveResult>
  onUpload?: (file: File) => Promise<UploadResult>
  onSaved: (expense: Expense) => void
  onClose: () => void
}

export const selectClass =
  "h-11 min-w-0 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"

/** Mounted only while open, so every visit starts from the expense as it is. */
export function ExpenseDialog({ expense, gone, date: firstDate, categories, places, lang, t, onSave, onUpload, onSaved, onClose }: Props) {
  const [amount, setAmount] = React.useState(expense ? amountText(expense.amount, places) : "")
  const [categoryId, setCategory] = React.useState(expense?.categoryId ?? "")
  const [date, setDate] = React.useState(expense?.date ?? firstDate)
  const [note, setNote] = React.useState(expense?.note ?? "")
  const [receipt, setReceipt] = React.useState<Receipt | null>(expense?.receipt ?? null)
  const [bad, setBad] = React.useState<"" | "amount" | "category" | "date">("")
  const [failure, setFailure] = React.useState("")
  const [uploading, setUploading] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  useKeepFocus(busy)
  const running = React.useRef(false)
  const upload = React.useRef(0)
  const attempt = React.useRef<{ print: string; key: string } | null>(null)
  const form = React.useRef<HTMLFormElement>(null)
  const file = React.useRef<HTMLInputElement>(null)

  async function attach(picked: File) {
    if (!onUpload) return
    const ticket = ++upload.current
    setFailure("")
    if (!picked.type.startsWith("image/") && picked.type !== "application/pdf") {
      setUploading("")
      return setFailure(t.wrongType)
    }
    if (picked.size > MAX_FILE_BYTES) {
      setUploading("")
      return setFailure(t.tooBig)
    }
    setUploading(picked.name)
    let result: UploadResult
    try {
      result = await onUpload(picked)
    } catch {
      result = { ok: false }
    }
    // A newer file was picked, or this one was removed.
    if (ticket !== upload.current) return
    setUploading("")
    if (!result.ok) return setFailure(result.error ?? t.uploadFailed)
    setReceipt({ name: picked.name, url: result.url })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (running.current || uploading || gone) return
    const minor = parseAmount(amount, places)
    const problem = !minor ? "amount" : !categoryId ? "category" : !date ? "date" : ""
    setBad(problem)
    if (problem || !minor) {
      form.current?.querySelector<HTMLElement>(`[name=${problem}]`)?.focus()
      return
    }
    const fields = { id: expense?.id, amount: minor, categoryId, date, note: note.trim(), receipt }
    const print = JSON.stringify(fields)
    if (attempt.current?.print !== print) attempt.current = { print, key: newKey() }

    running.current = true
    setBusy(true)
    setFailure("")
    let result: SaveResult
    try {
      result = await onSave({ ...fields, idempotencyKey: attempt.current.key })
    } catch {
      result = { ok: false }
    }
    running.current = false
    setBusy(false)
    if (!result.ok) return setFailure(result.error ?? t.saveFailed)
    onSaved({ ...fields, id: result.id })
  }

  const close = () => {
    if (running.current) return
    upload.current++
    onClose()
  }
  const link = receipt && safeLink(receipt.url)
  const error = bad === "amount" ? t.badAmount : bad === "category" ? t.badCategory : bad === "date" ? t.badDate : ""
  const field = "flex min-w-0 flex-col gap-1 text-sm font-medium"

  return (
    <Dialog
      open
      onOpenChange={(open: boolean) => {
        if (!open) close()
      }}
    >
      <DialogContent dir={lang === "ar" ? "rtl" : "ltr"} showCloseButton={false} className="max-h-[92dvh] overflow-y-auto text-start">
        <DialogTitle className="m-0 text-lg font-semibold tracking-normal">{expense ? t.editTitle : t.add}</DialogTitle>
        <DialogDescription className="sr-only">{t.title}</DialogDescription>
        <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-3">
          <label className={field}>
            {t.amount}
            <Input name="amount" dir="ltr" inputMode="decimal" autoComplete="off" className="h-11 text-end" value={amount} readOnly={busy} aria-invalid={bad === "amount" || undefined} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className={field}>
            {t.category}
            <select name="category" className={selectClass} value={categoryId} disabled={busy} aria-invalid={bad === "category" || undefined} onChange={(e) => setCategory(e.target.value)}>
              <option value="">{t.choose}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            {t.date}
            <Input name="date" type="date" className="h-11" value={date} readOnly={busy} aria-invalid={bad === "date" || undefined} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className={field}>
            {t.note}
            <Textarea name="note" maxLength={500} value={note} readOnly={busy} onChange={(e) => setNote(e.target.value)} />
          </label>
          {onUpload && (
            <div className="flex flex-col gap-1 text-sm">
              <span className="font-medium">{t.receipt}</span>
              <input
                ref={file}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(event) => {
                  const picked = event.target.files?.[0]
                  // So the same file can be picked again after a failure.
                  event.target.value = ""
                  if (picked) void attach(picked)
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => file.current?.click()}>
                  <Paperclip aria-hidden />
                  {receipt ? t.replace : t.attach}
                </Button>
                {(receipt || uploading) && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-11"
                    aria-label={t.detach}
                    disabled={busy}
                    onClick={() => {
                      upload.current++
                      setUploading("")
                      setReceipt(null)
                    }}
                  >
                    <X aria-hidden />
                  </Button>
                )}
              </div>
              <div role="status" className="break-all text-muted-foreground empty:hidden">
                {uploading ? (
                  `${t.uploading} ${uploading}`
                ) : receipt ? (
                  link ? (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="underline">
                      <bdi>{receipt.name}</bdi>
                    </a>
                  ) : (
                    <bdi>{receipt.name}</bdi>
                  )
                ) : null}
              </div>
            </div>
          )}
          {(error || failure || gone) && (
            <div role="alert" className="text-sm text-destructive">
              {gone ? t.gone : error || failure}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={close}>
              {t.cancel}
            </Button>
            <Button type="submit" className="h-11" disabled={busy || !!uploading || gone}>
              {busy ? t.saving : t.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
