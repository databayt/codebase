"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ChevronLeft, ChevronRight, Loader2, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { AgendaView } from "./agenda-view"
import {
  blankForm,
  clockText,
  formOf,
  monthWeeks,
  shiftAnchor,
  type CalendarDay,
  type CalendarEvent,
  type CalendarView,
  type EventForm,
} from "./dates"
import {
  EVENT_CALENDAR_DICTIONARY,
  type EventCalendarLang,
  type EventCalendarStrings,
} from "./dictionary"
import { EventDialog } from "./event-dialog"
import { MonthView } from "./month-view"
import type { ViewProps } from "./shared"
import { useEventCalendar, type UseEventCalendarOptions } from "./use-event-calendar"
import { WeekView } from "./week-view"

export type EventCalendarProps = Omit<UseEventCalendarOptions, "weekStart"> & {
  /** 0 is Sunday, 6 is Saturday. Defaults to Saturday in Arabic, Sunday in English. */
  weekStart?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: EventCalendarLang
  strings?: Partial<EventCalendarStrings>
  className?: string
}

type Open = { event?: CalendarEvent; initial: EventForm; key: number }

export function EventCalendar({ lang, strings, className, ...props }: EventCalendarProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const rtl = locale === "ar"
  const t = { ...EVENT_CALENDAR_DICTIONARY[locale], ...strings }
  const weekStart = props.weekStart ?? (rtl ? 6 : 0)
  const { timeZone } = props
  const calendar = useEventCalendar({ ...props, weekStart })
  const { view, anchor, days, mounted } = calendar

  const [open, setOpen] = React.useState<Open | null>(null)
  const [notice, setNotice] = React.useState("")
  const opener = React.useRef<HTMLElement | null>(null)
  const heading = React.useRef<HTMLDivElement>(null)
  const count = React.useRef(0)

  // Dates are formatted as plain UTC days, so no zone can shift them.
  const tag = `${locale}-u-ca-gregory`
  const format: ViewProps["format"] = (day, options) =>
    new Intl.DateTimeFormat(tag, { ...options, timeZone: "UTC" }).format(Date.parse(day))
  const clock = new Intl.DateTimeFormat(tag, { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
  const time = (minutes: number) =>
    clock.format(Date.parse(`2000-01-01T${clockText(minutes % 1440)}Z`))

  function show(event: CalendarEvent | undefined, initial: EventForm) {
    opener.current = document.activeElement as HTMLElement | null
    count.current += 1
    setNotice("")
    setOpen({ event, initial, key: count.current })
  }

  function close() {
    setOpen(null)
    // Back to what opened the dialog, or to the heading when that is gone.
    setTimeout(() => {
      const target = opener.current
      if (target?.isConnected && target !== document.body) target.focus()
      else heading.current?.focus()
    }, 50)
  }

  const shared: ViewProps = {
    t,
    rtl,
    timeZone,
    weekStart,
    anchor,
    today: calendar.today,
    events: calendar.events,
    format,
    time,
    onAnchor: calendar.setAnchor,
    onOpen: (event) => show(event, formOf(event, timeZone)),
    onNew: props.createEvent
      ? (day, minutes) => show(undefined, blankForm(day, minutes))
      : undefined,
  }

  const short = { day: "numeric", month: "short" } as const
  const title =
    view === "month"
      ? format(anchor, { month: "long", year: "numeric" })
      : `${format(days[0], short)} – ${format(days[days.length - 1], { ...short, year: "numeric" })}`

  const openAgenda = (day: CalendarDay) => {
    calendar.setAnchor(day)
    calendar.setView("agenda")
    heading.current?.focus()
  }

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      data-slot="event-calendar"
      data-view={mounted ? view : undefined}
      aria-label={t.calendar}
      role="group"
      className={cn("flex w-full min-w-0 flex-col gap-3 text-start", className)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div
          ref={heading}
          tabIndex={-1}
          aria-live="polite"
          className="me-auto rounded-md text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {mounted ? title : t.calendar}
        </div>
        <div className="flex items-center gap-1">
          {([-1, 1] as const).map((step) => (
            <React.Fragment key={step}>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!mounted}
                aria-label={step < 0 ? t.previous : t.next}
                onClick={() => calendar.setAnchor(shiftAnchor(view, anchor, step))}
              >
                {step < 0 ? (
                  <ChevronLeft className="rtl:rotate-180" aria-hidden />
                ) : (
                  <ChevronRight className="rtl:rotate-180" aria-hidden />
                )}
              </Button>
              {step < 0 && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={!mounted}
                  onClick={() => calendar.setAnchor(calendar.today)}
                >
                  {t.today}
                </Button>
              )}
            </React.Fragment>
          ))}
        </div>
        <div role="group" aria-label={t.views} className="flex rounded-lg border p-0.5">
          {(["month", "week", "agenda"] satisfies CalendarView[]).map((name) => (
            <Button
              key={name}
              type="button"
              size="sm"
              variant={mounted && view === name ? "secondary" : "ghost"}
              aria-pressed={mounted && view === name}
              disabled={!mounted}
              onClick={() => calendar.setView(name)}
            >
              {t[name]}
            </Button>
          ))}
        </div>
        {props.createEvent && (
          <Button
            type="button"
            disabled={!mounted}
            onClick={() => {
              const day = view === "agenda" ? calendar.today : anchor
              show(undefined, blankForm(day, 9 * 60))
            }}
          >
            <Plus aria-hidden />
            {t.newEvent}
          </Button>
        )}
      </div>

      <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground empty:hidden">
        {mounted && calendar.loading ? (
          <>
            <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
            {t.loading}
          </>
        ) : (
          notice
        )}
      </div>
      {calendar.loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/40 p-2 text-sm text-destructive"
        >
          <span className="me-auto">
            {calendar.loadError === true ? t.loadFailed : calendar.loadError}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={calendar.reload}>
            {t.retry}
          </Button>
        </div>
      )}

      {!mounted ? (
        <div aria-hidden className="h-96 rounded-xl border bg-muted/30" />
      ) : view === "month" ? (
        <MonthView
          {...shared}
          weeks={monthWeeks(anchor, weekStart)}
          compact={calendar.phone}
          onMore={openAgenda}
        />
      ) : view === "week" ? (
        <WeekView {...shared} days={days} nowMinutes={calendar.nowMinutes} />
      ) : (
        <AgendaView {...shared} days={days} loading={calendar.loading} />
      )}

      {open && (
        <EventDialog
          key={open.key}
          t={t}
          dir={rtl ? "rtl" : "ltr"}
          timeZone={timeZone}
          event={open.event}
          initial={open.initial}
          createEvent={props.createEvent}
          updateEvent={props.updateEvent}
          deleteEvent={props.deleteEvent}
          onClose={close}
          onSaved={(saved) => {
            calendar.changed((events) =>
              saved ? [...events.filter((e) => e.id !== saved.id), saved] : events
            )
            setNotice(t.saved)
            close()
          }}
          onDeleted={(id) => {
            calendar.changed((events) => events.filter((e) => e.id !== id))
            setNotice(t.removed)
            close()
          }}
        />
      )}
    </div>
  )
}
