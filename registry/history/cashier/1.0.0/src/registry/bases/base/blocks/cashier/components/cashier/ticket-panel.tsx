"use client"

import * as React from "react"
import { CircleAlert, Loader2, Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { CashierLang, CashierStrings } from "./dictionary"
import { OptionsDialog, Stepper } from "./options-dialog"
import {
  cashSuggestions,
  currencyDigits,
  formatMoney,
  parseAmount,
  putLine,
  setQuantity,
  type ResolvedLine,
  type Service,
  type Ticket,
} from "./ticket"

type Props = {
  ticket: Ticket
  lines: ResolvedLine[]
  total: number
  /** What was typed as received; empty means the exact amount. */
  cash: string
  busy: boolean
  /** Set after a failed charge; an empty string means no message from the server. */
  failure: string | null
  currency: string
  lang: CashierLang
  t: CashierStrings
  onEdit: (patch: Partial<Omit<Ticket, "key">>) => void
  onCash: (cash: string) => void
  onClear: () => void
  onCharge: () => void
}

export function TicketPanel(props: Props) {
  const { ticket, lines, total, cash, busy, failure, currency, lang, t, onEdit } = props
  const id = React.useId()
  const [editing, setEditing] = React.useState<string | null>(null)
  const alert = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const money = (value: number) => formatMoney(value, currency, lang)
  const digits = currencyDigits(currency)

  const tendered = cash === "" ? total : (parseAmount(cash, digits)?.minor ?? 0)
  const change = tendered - total
  const blocked = lines.some((line) => line.problem)
  const canCharge = lines.length > 0 && !blocked && !busy && change >= 0
  const edited = lines.find((line) => line.id === editing)

  React.useEffect(() => {
    if (failure !== null) alert.current?.focus()
  }, [failure])

  return (
    <div data-slot="ticket" className="flex flex-col gap-4 p-4" aria-busy={busy}>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h2 ref={heading} tabIndex={-1} className="m-0 text-lg font-bold text-foreground outline-none">
          {t.ticket}
        </h2>
        {lines.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            disabled={busy}
            onClick={() => {
              props.onClear()
              heading.current?.focus()
            }}
          >
            {t.clear}
          </Button>
        )}
      </div>

      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-4">
        {lines.length === 0 ? (
          <div className="rounded-lg border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
            {t.emptyTicket}
          </div>
        ) : (
          <ul className="m-0 list-none divide-y p-0">
            {lines.map(({ id: lineKey, line, item, options, total: lineTotal, problem }) => {
              const name = item?.name ?? t.goneName
              return (
                <li key={lineKey} data-slot="ticket-line" className="m-0 py-2">
                  <div className="flex justify-between gap-2">
                    <div className="min-w-0 text-sm">
                      <div className="font-semibold break-words">{name}</div>
                      {options.length > 0 && (
                        <div className="text-muted-foreground">
                          {options.map((option) => option.name).join(" · ")}
                        </div>
                      )}
                      {line.note && (
                        <div className="break-words text-muted-foreground italic">{line.note}</div>
                      )}
                      {problem && (
                        <div className="font-medium text-destructive">
                          {{ gone: t.gone, soldOut: t.soldOut, options: t.optionsChanged }[problem]}
                        </div>
                      )}
                    </div>
                    {!problem && <bdi className="shrink-0 text-sm font-semibold">{money(lineTotal)}</bdi>}
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <Stepper
                      value={line.quantity}
                      label={`${t.quantity}: ${name}`}
                      t={t}
                      onChange={(quantity) =>
                        onEdit({ lines: setQuantity(ticket.lines, lineKey, quantity) })
                      }
                    />
                    {item && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="ms-auto size-11 p-0"
                        aria-label={t.edit.replace("{name}", name)}
                        onClick={() => setEditing(lineKey)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      className={cn("size-11 p-0", !item && "ms-auto")}
                      aria-label={`${t.remove}: ${name}`}
                      onClick={() => {
                        onEdit({ lines: setQuantity(ticket.lines, lineKey, 0) })
                        heading.current?.focus()
                      }}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        <div role="group" aria-label={t.service} className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {(["dine-in", "takeaway"] satisfies Service[]).map((service) => (
            <button
              key={service}
              type="button"
              aria-pressed={ticket.service === service}
              onClick={() => ticket.service !== service && onEdit({ service })}
              className="h-11 rounded-md text-sm font-semibold text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:text-foreground"
            >
              {service === "takeaway" ? t.takeaway : t.dineIn}
            </button>
          ))}
        </div>
        <Input
          value={ticket.name}
          maxLength={60}
          className="h-11"
          placeholder={t.customer}
          aria-label={t.customer}
          onChange={(event) => onEdit({ name: event.target.value })}
        />
        <Input
          value={ticket.note}
          maxLength={280}
          className="h-11"
          placeholder={t.ticketNote}
          aria-label={t.ticketNote}
          onChange={(event) => onEdit({ note: event.target.value })}
        />

        <div className="flex items-center justify-between gap-3 border-t pt-3 text-xl font-extrabold">
          <span>{t.total}</span>
          <bdi data-slot="ticket-total">{money(total)}</bdi>
        </div>

        {lines.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <label htmlFor={`${id}-cash`} className="shrink-0 text-sm font-medium">
                {t.received}
              </label>
              <Input
                id={`${id}-cash`}
                name="received"
                value={cash}
                dir="ltr"
                inputMode={digits ? "decimal" : "numeric"}
                enterKeyHint="done"
                autoComplete="off"
                placeholder={(total / 10 ** digits).toFixed(digits)}
                className="h-12 text-end text-lg font-bold tabular-nums"
                onChange={(event) => {
                  const next = parseAmount(event.target.value, digits)
                  if (next) props.onCash(next.text)
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return
                  event.preventDefault()
                  // A key still held down from the last screen must not charge.
                  if (!event.repeat && canCharge) props.onCharge()
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
              <Button type="button" variant="outline" className="h-11 px-1" onClick={() => props.onCash("")}>
                {t.exact}
              </Button>
              {cashSuggestions(total, digits).map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  variant="outline"
                  className="h-11 px-1 text-xs tabular-nums"
                  onClick={() => props.onCash(String(amount / 10 ** digits))}
                >
                  <bdi>{money(amount)}</bdi>
                </Button>
              ))}
            </div>
            {cash !== "" && (
              <div
                role="status"
                data-slot="ticket-change"
                className={cn("flex justify-between gap-3 text-lg font-bold", change < 0 && "text-destructive")}
              >
                <span>{change < 0 ? t.short : t.change}</span>
                <bdi>{money(Math.abs(change))}</bdi>
              </div>
            )}
          </div>
        )}
      </fieldset>

      {blocked && (
        <div role="alert" className="text-sm font-medium text-destructive">
          {t.blocked}
        </div>
      )}
      {failure !== null && (
        <div
          ref={alert}
          role="alert"
          tabIndex={-1}
          className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive outline-none"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {failure || t.failed}
        </div>
      )}
      <Button
        type="button"
        data-slot="ticket-charge"
        className="h-14 w-full text-base"
        disabled={!canCharge}
        onClick={props.onCharge}
      >
        {busy && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
        {busy ? t.charging : t.charge.replace("{price}", money(total))}
      </Button>

      <OptionsDialog
        item={edited?.item}
        line={edited?.line}
        currency={currency}
        lang={lang}
        t={t}
        onClose={() => setEditing(null)}
        onSave={(line) => {
          onEdit({ lines: putLine(ticket.lines, line, editing!) })
          setEditing(null)
        }}
      />
    </div>
  )
}
