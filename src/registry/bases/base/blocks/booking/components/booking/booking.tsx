"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DayPicker } from "./day-picker"
import { Details, Review } from "./details"
import { BOOKING_DICTIONARY, type BookingLang, type BookingStrings } from "./dictionary"
import { formatDay, formatMoney, formatRange, slotTimes, zoneName, type CalendarDay } from "./time"
import { useBooking, type UseBookingOptions } from "./use-booking"

export type BookingProps = UseBookingOptions & {
  /** ISO 4217 code, needed to show prices. */
  currency?: string
  /** Say which days are closed. A day left open may still have no free time. */
  isDayOpen?: (day: CalendarDay, resourceId: string) => boolean
  /** 0 is Sunday. Defaults to Sunday in English and Saturday in Arabic. */
  weekStartsOn?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: BookingLang
  strings?: Partial<BookingStrings>
  className?: string
}

export function Booking({
  currency,
  isDayOpen,
  weekStartsOn,
  lang,
  strings,
  className,
  ...options
}: BookingProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...BOOKING_DICTIONARY[locale], ...strings }
  const { resources, timeZone } = options
  const booking = useBooking(options)
  const { step, resource, day, slot, loaded, today, failure } = booking

  const id = React.useId()
  const heading = React.useRef<HTMLHeadingElement>(null)
  const notice = React.useRef<HTMLDivElement>(null)
  const shown = React.useRef(step)
  const taken = failure?.taken ?? false
  // Focus follows a move or a refusal, but is never taken on page load.
  React.useEffect(() => {
    if (taken && notice.current) notice.current.focus()
    else if (shown.current !== step) heading.current?.focus()
    shown.current = step
  }, [step, taken])

  const price =
    resource?.price !== undefined && currency
      ? formatMoney(resource.price, currency, locale)
      : null
  const fullDay = day ? formatDay(day, locale, { weekday: "long", day: "numeric", month: "long" }) : ""
  const range = slot ? formatRange(slot, locale, timeZone) : ""
  const position = { time: 1, details: 2, review: 3, done: 3 }[step]
  const titles = { time: t.timeStep, details: t.detailsStep, review: t.reviewStep, done: t.doneTitle }
  const [before, after] = t.reference.split("{ref}")

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="booking"
      className={cn("mx-auto w-full max-w-3xl p-4 text-start text-foreground", className)}
    >
      {step === "done" ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border bg-card px-6 py-12 text-center">
          <CircleCheck className="size-12 text-primary" aria-hidden />
          <h2 ref={heading} tabIndex={-1} className="m-0 text-2xl font-bold text-foreground outline-none">
            {t.doneTitle}
          </h2>
          <div className="font-medium">{resource?.name}</div>
          <div className="text-muted-foreground">
            {fullDay} · {range}
          </div>
          {booking.reference && (
            <div className="font-semibold">
              {before}
              <bdi>{booking.reference}</bdi>
              {after}
            </div>
          )}
          <Button type="button" variant="outline" className="mt-4 h-11 px-5" onClick={booking.again}>
            {t.again}
          </Button>
        </div>
      ) : (
        <>
          <div className="text-sm text-muted-foreground">
            {t.position.replace("{n}", String(position)).replace("{total}", "3")}
          </div>
          <h2
            ref={heading}
            tabIndex={-1}
            className="m-0 mb-5 text-2xl font-bold text-foreground outline-none"
          >
            {titles[step]}
          </h2>
        </>
      )}

      {step === "time" && !resource && (
        <div className="py-12 text-center text-muted-foreground">{t.none}</div>
      )}

      {step === "time" && resource && (
        <div className="flex flex-col gap-5">
          {taken && (
            <div
              ref={notice}
              role="alert"
              tabIndex={-1}
              className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive outline-none"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t.taken}
            </div>
          )}

          {resources.length > 1 && (
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-medium">{t.resource}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {resources.map((item) => (
                  <label
                    key={item.id}
                    className={cn(
                      "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      item.id === resource.id && "border-primary bg-muted"
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-resource`}
                      value={item.id}
                      checked={item.id === resource.id}
                      onChange={() => booking.chooseResource(item.id)}
                      className="size-4 shrink-0 accent-primary"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold break-words">{item.name}</span>
                      {item.description && (
                        <span className="block text-sm text-muted-foreground">{item.description}</span>
                      )}
                    </span>
                    {item.price !== undefined && currency && (
                      <bdi className="shrink-0 text-sm font-medium">
                        {formatMoney(item.price, currency, locale)}
                      </bdi>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid items-start gap-5 md:grid-cols-2">
            <div className="min-w-0">
              <div className="mb-2 text-sm font-medium">{t.day}</div>
              {today && booking.lastDay ? (
                <DayPicker
                  lang={locale}
                  t={t}
                  value={day}
                  first={today}
                  last={booking.lastDay}
                  weekStart={weekStartsOn ?? (locale === "ar" ? 6 : 0)}
                  isOpen={(on) => isDayOpen?.(on, resource.id) ?? true}
                  onPick={booking.chooseDay}
                />
              ) : (
                <div className="h-80 rounded-xl border bg-card" />
              )}
            </div>

            <div className="min-w-0" data-slot="booking-times">
              <div className="mb-2 text-sm font-medium">{t.time}</div>
              <div role="status" className="sr-only">
                {loaded.status === "loading"
                  ? t.loading
                  : loaded.status === "ready"
                    ? loaded.slots.length
                      ? t.found.replace("{n}", String(loaded.slots.length))
                      : t.noSlots
                    : ""}
              </div>
              {loaded.status === "idle" && (
                <div className="text-sm text-muted-foreground">{t.pickDay}</div>
              )}
              {loaded.status === "loading" && (
                <div aria-hidden className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 motion-safe:animate-spin" />
                  {t.loading}
                </div>
              )}
              {loaded.status === "error" && (
                <div role="alert" className="flex flex-col items-start gap-2 text-sm text-destructive">
                  {loaded.error || t.loadFailed}
                  <Button type="button" variant="outline" className="h-11" onClick={booking.reload}>
                    {t.retry}
                  </Button>
                </div>
              )}
              {loaded.status === "ready" && !loaded.slots.length && (
                <div className="text-sm text-muted-foreground">{t.noSlots}</div>
              )}
              {loaded.slots.length > 0 && (
                <div role="group" aria-label={t.time} className="grid grid-cols-3 gap-2">
                  {loaded.slots.map((item) => {
                    const times = slotTimes(item, locale, timeZone)
                    return (
                      <button
                        key={item.start}
                        type="button"
                        data-start={item.start}
                        aria-pressed={item.start === slot?.start}
                        onClick={() => booking.chooseSlot(item)}
                        className="flex min-h-12 flex-col items-center justify-center rounded-lg border bg-card px-1 py-1 text-sm font-medium tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      >
                        <bdi>{times.start}</bdi>
                        <span className="text-xs font-normal opacity-70">
                          – <bdi>{times.end}</bdi>
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="mt-3 text-xs text-muted-foreground">
                {today && t.zone.replace("{zone}", zoneName(locale, timeZone))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div role="status" className="min-w-0 text-sm font-medium">
              {slot && `${fullDay} · ${range}`}
            </div>
            <Button type="button" className="ms-auto h-11 px-5" disabled={!slot} onClick={booking.toDetails}>
              {t.continue}
            </Button>
          </div>
        </div>
      )}

      {step === "details" && (
        <Details
          t={t}
          details={booking.details}
          errors={booking.errors}
          onEdit={booking.edit}
          onBack={booking.toTime}
          onNext={booking.toReview}
        />
      )}

      {step === "review" && resource && (
        <Review
          t={t}
          rows={(
            [
              [t.resource, resource.name],
              [t.day, fullDay],
              [t.time, range],
              [t.price, price ?? ""],
              [t.name, booking.details.name],
              [t.email, booking.details.email],
              [t.phone, booking.details.phone],
              [t.note, booking.details.note],
            ] as [string, string][]
          ).filter(([, value]) => value.trim())}
          busy={booking.busy}
          failure={failure && !failure.taken ? (failure.message ?? "") : null}
          onBack={() => booking.toDetails()}
          onConfirm={booking.submit}
        />
      )}
    </div>
  )
}
