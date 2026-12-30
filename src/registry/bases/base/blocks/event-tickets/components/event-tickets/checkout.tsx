"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { TicketsStrings } from "./dictionary"
import { countdown } from "./format"
import type { Buyer } from "./types"
import type { useEventTickets } from "./use-event-tickets"

type Props = {
  tickets: ReturnType<typeof useEventTickets>
  t: TicketsStrings
  /** The total as text. */
  total: string
}

export function Checkout({ tickets, t, total }: Props) {
  const { buyer, errors, places, names, busy, expired, unknown, remaining } = tickets
  const id = React.useId()
  const form = React.useRef<HTMLFormElement>(null)
  const alert = React.useRef<HTMLDivElement>(null)
  const was = React.useRef(expired)
  React.useEffect(() => {
    const at = document.activeElement
    // Announced either way: the focus is not taken from somebody typing.
    if (expired && !(at instanceof HTMLInputElement && form.current?.contains(at))) alert.current?.focus()
    // Hold again went away with the notice.
    if (!expired && was.current && (!at || at === document.body)) {
      form.current?.querySelector<HTMLElement>("[data-place]")?.focus()
    }
    was.current = expired
  }, [expired])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const wrong = await tickets.placeOrder()
    if (wrong) form.current?.querySelector<HTMLElement>(`[name=${wrong}]`)?.focus()
  }

  const inputs: [keyof Buyer, string, string, string][] = [
    ["name", t.name, "text", "name"],
    ["email", t.email, "email", "email"],
    ["phone", `${t.phone} (${t.optional})`, "tel", "tel"],
  ]

  return (
    <form ref={form} onSubmit={submit} noValidate className="flex flex-col gap-4">
      {expired ? (
        <div
          ref={alert}
          role="alert"
          tabIndex={-1}
          data-expired
          className="rounded-xl border border-destructive/50 p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div className="mb-2">{t.expired}</div>
          <Button type="button" className="h-11 aria-disabled:opacity-50" aria-disabled={!!busy} onClick={() => void tickets.takeHold()}>
            {busy === "hold" ? t.holding : t.holdAgain}
          </Button>
        </div>
      ) : (
        remaining !== null && (
          <div role="timer" data-timer className="rounded-xl border bg-muted p-3 text-sm font-medium tabular-nums">
            {t.heldFor.replace("{time}", countdown(remaining))}
          </div>
        )
      )}

      {inputs.map(([name, label, type, autoComplete]) => (
        <div key={name} className="flex flex-col gap-1">
          <label htmlFor={`${id}-${name}`} className="text-sm font-medium">
            {label}
          </label>
          <Input
            id={`${id}-${name}`}
            name={name}
            type={type}
            autoComplete={autoComplete}
            maxLength={160}
            // An order with no answer is sent again as it was.
            readOnly={unknown}
            dir={name === "name" ? undefined : "ltr"}
            className={cn("h-11", unknown && "opacity-60")}
            value={buyer[name]}
            aria-invalid={!!errors[name]}
            aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
            onChange={(e) => tickets.setBuyer(name, e.target.value)}
          />
          {errors[name] && (
            <div id={`${id}-${name}-error`} role="alert" className="text-xs text-destructive">
              {t[errors[name]]}
            </div>
          )}
        </div>
      ))}

      {places.map((place) => (
        <label key={place.key} className="flex flex-col gap-1 text-sm">
          <span>
            {t.ticketName.replace("{n}", String(place.number)).replace("{type}", () => place.type.name)}{" "}
            <span className="text-muted-foreground">({t.optional})</span>
          </span>
          <Input
            name={`ticket-${place.key}`}
            maxLength={120}
            readOnly={unknown}
            className={cn("h-11", unknown && "opacity-60")}
            value={names[place.key] ?? ""}
            onChange={(e) => tickets.setName(place.key, e.target.value)}
          />
        </label>
      ))}

      <div className="flex justify-between border-t pt-3 font-semibold">
        <span>{t.total}</span>
        <bdi data-total>{total}</bdi>
      </div>
      <div className="text-xs text-muted-foreground">{t.noCharge}</div>
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" className="h-11 px-5 aria-disabled:opacity-40" aria-disabled={!!busy || unknown} onClick={tickets.back}>
          {t.back}
        </Button>
        <Button type="submit" data-place className="h-11 px-6 aria-disabled:opacity-50" aria-disabled={!!busy || expired}>
          {busy === "order" ? t.placing : unknown ? t.check : t.place}
        </Button>
      </div>
    </form>
  )
}
