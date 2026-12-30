"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CircleCheck, Printer, ReceiptText, Search, SlidersHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

import { CASHIER_DICTIONARY, type CashierLang, type CashierStrings } from "./dictionary"
import { OptionsDialog } from "./options-dialog"
import { PrintCopy, Receipt, type ReceiptData } from "./receipt"
import {
  currencyDigits,
  fold,
  formatMoney,
  parseAmount,
  putLine,
  resolveLines,
  type MenuCategory,
  type MenuItem,
  type Service,
  type TicketLine,
} from "./ticket"
import { TicketPanel } from "./ticket-panel"
import { useTicket } from "./use-ticket"

export type Sale = {
  /** Store it with the sale: a repeat must return that sale, not make another. */
  idempotencyKey: string
  lines: TicketLine[]
  service: Service
  name: string
  note: string
  /** In minor units. `total` is what was shown: compare it, never charge it. */
  total: number
  tendered: number
}

export type SaleResult =
  /** Send `total` when your price differs from the one shown. */
  { ok: true; reference?: string; total?: number } | { ok: false; error?: string }

export type CashierProps = {
  /** Already in the cashier's language. Prices are whole minor units. */
  menu: MenuCategory[]
  /** ISO 4217 code. */
  currency: string
  submit: (sale: Sale) => Promise<SaleResult>
  /** Printed at the top of the receipt. */
  receiptTitle?: string
  storageKey?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: CashierLang
  strings?: Partial<CashierStrings>
  className?: string
}

// Tablet and up shows the ticket beside the menu; phones open it in a sheet.
const WIDE = "(min-width: 768px)"
function watchWide(listener: () => void) {
  const query = window.matchMedia(WIDE)
  query.addEventListener("change", listener)
  return () => query.removeEventListener("change", listener)
}

export function Cashier({
  menu,
  currency,
  submit,
  receiptTitle,
  storageKey = "cashier",
  lang,
  strings,
  className,
}: CashierProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...CASHIER_DICTIONARY[locale], ...strings }
  const dir = locale === "ar" ? "rtl" : "ltr"
  const money = (value: number) => formatMoney(value, currency, locale)

  const till = useTicket(storageKey)
  const { ticket } = till
  const lines = resolveLines(ticket.lines, menu)
  const total = lines.reduce((sum, line) => sum + (line.problem ? 0 : line.total), 0)
  const count = ticket.lines.reduce((sum, line) => sum + line.quantity, 0)
  const wide = React.useSyncExternalStore(
    watchWide,
    () => window.matchMedia(WIDE).matches,
    () => true
  )

  const [category, setCategory] = React.useState("")
  const [query, setQuery] = React.useState("")
  const [dialogId, setDialogId] = React.useState("")
  const [sheet, setSheet] = React.useState(false)
  const [cash, setCash] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const [receipt, setReceipt] = React.useState<ReceiptData | null>(null)
  const [announce, setAnnounce] = React.useState("")
  const charging = React.useRef(false)
  const search = React.useRef<HTMLInputElement>(null)
  const next = React.useRef<HTMLButtonElement>(null)

  const sold = !!receipt
  const wasSold = React.useRef(false)
  React.useEffect(() => {
    if (sold) next.current?.focus()
    else if (wasSold.current) search.current?.focus()
    wasSold.current = sold
  }, [sold])

  const words = fold(query).split(/\s+/).filter(Boolean)
  // A search looks through the whole menu, and so does a category that is gone.
  const chosen = words.length ? undefined : menu.find((c) => c.id === category)
  const shown = (chosen ? [chosen] : menu).flatMap((c) =>
    c.items.filter((item) => words.every((word) => fold(item.name).includes(word)))
  )
  const allItems = menu.flatMap((c) => c.items)

  function add(line: TicketLine) {
    // A line added while the sale is in the air would be cleared with it.
    if (charging.current) return false
    const before = till.read().lines
    const lines = putLine(before, line)
    if (lines === before) {
      setFailure(t.ticketFull)
      setAnnounce(t.ticketFull)
      return false
    }
    setFailure(null)
    till.edit({ lines })
    const name = allItems.find((item) => item.id === line.itemId)?.name ?? ""
    // A repeat of the same text would not be read again.
    setAnnounce((said) => t.added.replace("{name}", name) + (said.endsWith(" ") ? "" : " "))
    return true
  }

  /** One tap adds a plain item; a required choice asks first. */
  function tap(item: MenuItem) {
    if (item.soldOut) return
    if (item.groups?.some((group) => group.min > 0)) return setDialogId(item.id)
    add({ itemId: item.id, optionIds: [], quantity: 1, note: "" })
  }

  async function charge() {
    if (charging.current) return
    const current = till.read()
    const priced = resolveLines(current.lines, menu)
    if (!priced.length || priced.some((line) => line.problem)) return
    const due = priced.reduce((sum, line) => sum + line.total, 0)
    const tendered = cash === "" ? due : (parseAmount(cash, currencyDigits(currency))?.minor ?? 0)
    if (tendered < due) return

    charging.current = true
    setBusy(true)
    setFailure(null)
    let result: SaleResult
    try {
      result = await submit({
        idempotencyKey: till.takeKey(),
        lines: current.lines,
        service: current.service,
        name: current.name.trim(),
        note: current.note.trim(),
        total: due,
        tendered,
      })
    } catch {
      result = { ok: false }
    }
    charging.current = false
    setBusy(false)
    if (!result.ok) return setFailure(result.error ?? "")

    setReceipt({
      issuedAt: new Date(),
      reference: result.reference,
      service: current.service,
      name: current.name.trim(),
      note: current.note.trim(),
      lines: priced.map((line) => ({
        name: line.item!.name,
        options: line.options.map((option) => option.name),
        note: line.line.note,
        quantity: line.line.quantity,
        total: line.total,
      })),
      total: result.total ?? due,
      tendered,
    })
    till.clear()
    setCash("")
    setQuery("")
    setSheet(false)
  }

  if (receipt) {
    const change = receipt.tendered - receipt.total
    const print = { receipt, title: receiptTitle, currency, lang: locale, t }
    return (
      <div
        dir={dir}
        data-slot="cashier"
        className={cn("w-full bg-background px-4 py-8 text-foreground", className)}
      >
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-center">
          <CircleCheck className="size-12 text-primary" aria-hidden />
          <div role="status" className="text-xl font-bold">
            {t.done}
            {change !== 0 && (
              <div className={cn("mt-1 text-3xl font-extrabold", change < 0 && "text-destructive")}>
                {change < 0 ? t.stillOwed : t.change} <bdi>{money(Math.abs(change))}</bdi>
              </div>
            )}
          </div>
          <Button ref={next} type="button" className="h-14 w-full text-base" onClick={() => setReceipt(null)}>
            {t.newTicket}
          </Button>
          <Button type="button" variant="outline" className="h-12 w-full" onClick={() => window.print()}>
            <Printer aria-hidden />
            {t.print}
          </Button>
          <div className="w-full rounded-lg border bg-card p-4">
            <Receipt {...print} />
          </div>
        </div>
        <PrintCopy {...print} />
      </div>
    )
  }

  const panel = (
    <TicketPanel
      ticket={ticket}
      lines={lines}
      total={total}
      cash={cash}
      busy={busy}
      failure={failure}
      currency={currency}
      lang={locale}
      t={t}
      onEdit={(patch) => {
        setFailure(null)
        till.edit(patch)
      }}
      onCash={setCash}
      onClear={() => {
        setFailure(null)
        setCash("")
        till.clear()
      }}
      onCharge={charge}
    />
  )

  const chip =
    "h-11 shrink-0 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"

  return (
    <div
      dir={dir}
      data-slot="cashier"
      className={cn(
        "w-full bg-background text-start text-foreground md:grid md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_24rem]",
        className
      )}
    >
      <span role="status" className="sr-only">
        {announce}
      </span>
      <section aria-label={t.menu} className="min-w-0 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" aria-hidden />
          <Input
            ref={search}
            type="search"
            value={query}
            enterKeyHint="done"
            className="h-11 ps-9 text-base"
            placeholder={t.search}
            aria-label={t.search}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              // One match left: Enter adds it, so hands stay on the keyboard.
              if (event.key !== "Enter" || event.repeat || !words.length || shown.length !== 1) return
              event.preventDefault()
              tap(shown[0])
              setQuery("")
            }}
          />
        </div>
        <div role="group" aria-label={t.categories} className="flex gap-2 overflow-x-auto py-3">
          {[{ id: "", name: t.all }, ...menu].map((c) => (
            <button
              key={c.id}
              type="button"
              className={chip}
              aria-pressed={!words.length && (chosen?.id ?? "") === c.id}
              onClick={() => {
                setCategory(c.id)
                setQuery("")
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            {t.noMatch}
          </div>
        ) : (
          <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((item) => (
              <li key={item.id} className="m-0 flex min-w-0 flex-col rounded-xl border bg-card">
                <button
                  type="button"
                  data-item={item.id}
                  disabled={item.soldOut || busy || !till.ready}
                  onClick={() => tap(item)}
                  className="flex min-h-20 w-full flex-1 flex-col justify-between gap-1 rounded-xl p-3 text-start outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted disabled:opacity-60 disabled:hover:bg-card"
                >
                  <span className="text-sm font-semibold break-words">{item.name}</span>
                  <span className="text-sm">
                    <bdi>{money(item.price)}</bdi>
                    {item.soldOut && <span className="text-destructive"> · {t.soldOut}</span>}
                  </span>
                </button>
                {!!item.groups?.length && !item.soldOut && (
                  <button
                    type="button"
                    disabled={busy || !till.ready}
                    onClick={() => setDialogId(item.id)}
                    aria-label={t.options.replace("{name}", item.name)}
                    className="flex h-11 items-center justify-center rounded-b-xl border-t outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <SlidersHorizontal className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {wide ? (
        <aside aria-label={t.ticket} className="sticky top-0 h-dvh self-start overflow-y-auto border-s">
          {panel}
        </aside>
      ) : (
        <>
          <div className="sticky bottom-0 z-10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button
              type="button"
              data-slot="ticket-bar"
              className="flex h-14 w-full gap-3 rounded-full px-5 text-base shadow-lg"
              onClick={() => setSheet(true)}
            >
              <ReceiptText aria-hidden />
              <span className="flex-1 text-start">{t.ticket}</span>
              <span className="rounded-full bg-background px-2 text-sm text-foreground">{count}</span>
              <bdi>{money(total)}</bdi>
            </Button>
          </div>
          <Sheet open={sheet} onOpenChange={setSheet}>
            <SheetContent
              side="bottom"
              showCloseButton={false}
              dir={dir}
              className="max-h-[92dvh] gap-0 overflow-y-auto rounded-t-2xl text-start"
            >
              <SheetTitle className="sr-only">{t.ticket}</SheetTitle>
              <SheetDescription className="sr-only">{t.ticket}</SheetDescription>
              <Button type="button" variant="ghost" className="mx-2 mt-2 h-11 self-end" onClick={() => setSheet(false)}>
                {t.close}
              </Button>
              {panel}
            </SheetContent>
          </Sheet>
        </>
      )}

      <OptionsDialog
        item={allItems.find((item) => item.id === dialogId)}
        currency={currency}
        lang={locale}
        t={t}
        onClose={() => setDialogId("")}
        onSave={(line) => {
          if (add(line)) setDialogId("")
        }}
      />
    </div>
  )
}
