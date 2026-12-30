"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CalendarDays, MapPin } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Checkout } from "./checkout"
import { TicketChoice } from "./choose"
import { TICKETS_DICTIONARY, type TicketsLang, type TicketsStrings } from "./dictionary"
import { formatMoney, formatWhen, zonesDiffer } from "./format"
import { Issued } from "./issued"
import { useEventTickets, type UseEventTicketsOptions } from "./use-event-tickets"

export type EventTicketsProps = UseEventTicketsOptions & {
  /** ISO 4217 code of the prices. */
  currency: string
  /** Defaults to the reader's own zone. */
  readerTimeZone?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: TicketsLang
  strings?: Partial<TicketsStrings>
  className?: string
}

const never = () => () => {}

export function EventTickets(props: EventTicketsProps) {
  const { event, currency } = props
  const params = useParams<{ lang?: string }>()
  const lang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...TICKETS_DICTIONARY[lang], ...props.strings }
  const tickets = useEventTickets(props)
  const { step, types, busy, notice, count, now } = tickets

  // The server cannot know where the reader is.
  const reader = React.useSyncExternalStore(
    never,
    () => props.readerTimeZone ?? new Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null
  )
  const when = (zone: string) => formatWhen(event.startsAt, event.endsAt, lang, zone)

  const heading = React.useRef<HTMLHeadingElement>(null)
  const problem = React.useRef<HTMLDivElement>(null)
  const shown = React.useRef(step)
  const soldOut = notice?.kind === "soldOut"
  // Focus follows a move or a refusal, but is never taken on page load.
  React.useEffect(() => {
    if (soldOut) problem.current?.focus()
    else if (shown.current !== step) heading.current?.focus()
    shown.current = step
  }, [step, soldOut])

  const total = tickets.total ? formatMoney(tickets.total, currency, lang) : t.free
  const message = notice
    ? notice.message ||
      { holdFailed: t.holdFailed, orderFailed: t.orderFailed, soldOut: t.gone, unknown: t.unknown }[notice.kind]
    : ""

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-slot="event-tickets"
      data-step={step}
      className={cn("mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 text-start text-foreground", props.className)}
    >
      {event.image && (
        <img src={event.image} alt="" className="aspect-[5/2] w-full rounded-xl bg-muted object-cover" />
      )}
      <div>
        <h1 className="m-0 text-2xl font-bold break-words text-foreground">{event.title}</h1>
        {event.summary && (
          <div dir="auto" className="mt-1 text-muted-foreground">
            {event.summary}
          </div>
        )}
      </div>
      <dl className="m-0 flex flex-col gap-3 text-sm">
        <div className="flex gap-3">
          <dt>
            <CalendarDays className="size-5 text-muted-foreground" aria-hidden />
            <span className="sr-only">{t.when}</span>
          </dt>
          <dd className="m-0 min-w-0">
            {/* Server and browser may punctuate a date differently. */}
            <div data-when suppressHydrationWarning className="font-medium">
              {when(event.timeZone)}
            </div>
            {reader && zonesDiffer(event.startsAt, event.endsAt, event.timeZone, reader) && (
              <div data-yours className="text-muted-foreground">
                {t.yourTime.replace("{when}", () => when(reader))}
              </div>
            )}
          </dd>
        </div>
        <div className="flex gap-3">
          <dt>
            <MapPin className="size-5 text-muted-foreground" aria-hidden />
            <span className="sr-only">{t.where}</span>
          </dt>
          <dd className="m-0 min-w-0 break-words">
            <div className="font-medium">{event.venue}</div>
            <div className="text-muted-foreground">{event.address}</div>
          </dd>
        </div>
      </dl>

      <h2
        ref={heading}
        tabIndex={-1}
        className="m-0 rounded-sm border-t pt-4 text-xl font-bold text-foreground outline-none"
      >
        {step === "choose" ? t.tickets : step === "details" ? t.details : t.doneTitle}
      </h2>

      {message && (
        <div
          ref={problem}
          role="alert"
          tabIndex={-1}
          data-notice={notice?.kind}
          className="rounded-xl border border-destructive/50 p-3 text-sm text-destructive outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {message}
        </div>
      )}

      {step === "choose" && (
        <>
          <TicketChoice
            types={types}
            quantities={tickets.quantities}
            now={now}
            t={t}
            lang={lang}
            currency={currency}
            timeZone={event.timeZone}
            onQuantity={tickets.setQuantity}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <div role="status" className="font-semibold">
              {count ? (
                <>
                  {t.total}: <bdi data-total>{total}</bdi>
                </>
              ) : (
                <span className="text-sm font-normal text-muted-foreground">{t.none}</span>
              )}
            </div>
            <Button
              type="button"
              data-continue
              className="ms-auto h-11 px-6 aria-disabled:opacity-50"
              aria-disabled={!count || !!busy}
              onClick={() => void tickets.takeHold()}
            >
              {busy === "hold" ? t.holding : t.continue}
            </Button>
          </div>
        </>
      )}

      {step === "details" && <Checkout tickets={tickets} t={t} total={total} />}

      {step === "done" && tickets.done && (
        <Issued event={event} types={types} t={t} onAgain={tickets.again} {...tickets.done} />
      )}
    </div>
  )
}
