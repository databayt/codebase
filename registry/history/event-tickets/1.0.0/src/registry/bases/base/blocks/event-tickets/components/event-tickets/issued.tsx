"use client"

import { CalendarPlus } from "lucide-react"

import { Button } from "@/components/ui/button"

import { download, eventCalendar } from "./calendar"
import type { TicketsStrings } from "./dictionary"
import type { EventInfo, IssuedTicket, TicketType } from "./types"

type Props = {
  event: EventInfo
  types: TicketType[]
  orderId: string
  tickets: IssuedTicket[]
  t: TicketsStrings
  onAgain: () => void
}

export function Issued({ event, types, orderId, tickets, t, onAgain }: Props) {
  const [before, after] = t.order.split("{ref}")
  return (
    <div className="flex flex-col gap-3">
      <div className="text-sm text-muted-foreground">
        {before}
        <bdi>{orderId}</bdi>
        {after} · {t.show}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {tickets.map((ticket) => (
          <div key={ticket.id} data-ticket className="flex min-w-0 flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center">
            <div className="font-semibold">{types.find((type) => type.id === ticket.ticketId)?.name}</div>
            {ticket.name && <div className="text-sm break-words">{ticket.name}</div>}
            {ticket.qr && (
              // White behind it, so that a scanner can read it on a dark screen.
              <img src={ticket.qr} alt={t.qr.replace("{code}", () => ticket.code)} className="size-40 rounded-md bg-white p-2" />
            )}
            <div className="text-xs text-muted-foreground">{t.code}</div>
            <bdi dir="ltr" data-code className="max-w-full font-mono text-lg font-bold break-all select-all">
              {ticket.code}
            </bdi>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          className="h-11 px-5"
          data-calendar
          onClick={() => download("event.ics", eventCalendar(event, `${orderId}-${event.id}@tickets`, Date.now()))}
        >
          <CalendarPlus aria-hidden />
          {t.calendar}
        </Button>
        <Button type="button" variant="outline" className="h-11 px-5" onClick={onAgain}>
          {t.again}
        </Button>
      </div>
    </div>
  )
}
