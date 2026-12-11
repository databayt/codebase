import { CalendarDays, Clock, MapPin } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Countdown,
  type CountdownDictionary,
} from "@/registry/bases/base/blocks/event-01/components/event-01-countdown"

export type EventItem = {
  day: string
  month: string
  title: string
  time: string
  location: string
  /** `featured` is filled with the primary color; `past` is dimmed. */
  state?: "featured" | "upcoming" | "past"
}

export type EventDictionary = {
  title: string
  description: string
  featured: {
    title: string
    location: string
    date: string
    time: string
    /** ISO 8601 date-time the countdown runs to. */
    target: string
  }
  countdown: CountdownDictionary
  events: EventItem[]
  listLabel: string
}

/**
 * Event section: a glowing header with the headline event and a live
 * countdown, above a row of date cards.
 */
export function Event({
  dictionary,
  lang,
  className,
}: {
  dictionary: EventDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const { featured } = dictionary

  return (
    <section
      dir={dir}
      className={cn("mx-auto w-full max-w-6xl px-4 py-12 md:py-20", className)}
    >
      {/* Lamp-style header */}
      <div className="relative isolate overflow-hidden rounded-3xl border bg-card px-6 py-14 text-center md:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-56 w-4/5 max-w-2xl bg-[radial-gradient(ellipse_at_top,var(--primary),transparent_70%)] opacity-30 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-px w-3/5 max-w-md bg-gradient-to-r from-transparent via-primary to-transparent"
        />
        <p className="text-sm font-medium text-muted-foreground">
          {dictionary.description}
        </p>
        <h2 className="mt-2 font-heading text-3xl font-bold text-balance md:text-5xl">
          {dictionary.title}
        </h2>
        <div className="mt-8 flex flex-col items-center gap-4">
          <h3 className="text-xl font-medium md:text-2xl">{featured.title}</h3>
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-4" />
              {featured.location}
            </li>
            <li className="flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="size-4" />
              {featured.date}
            </li>
            <li className="flex items-center gap-2">
              <Clock aria-hidden="true" className="size-4" />
              {featured.time}
            </li>
          </ul>
          <Countdown
            target={featured.target}
            dictionary={dictionary.countdown}
            className="mt-2 w-full max-w-sm"
          />
        </div>
      </div>

      {/* Date cards */}
      <ul
        aria-label={dictionary.listLabel}
        className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {dictionary.events.map((event) => {
          const featuredCard = event.state === "featured"
          const past = event.state === "past"
          return (
            <li
              key={event.title}
              className={cn(
                "flex h-full flex-col rounded-2xl p-6 md:p-8",
                featuredCard
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground",
                past && "text-muted-foreground opacity-70"
              )}
            >
              <span className="text-6xl font-light tabular-nums">
                {event.day}
              </span>
              <span className="mb-8 text-sm tracking-wide">{event.month}</span>
              <h3 className="mb-4 text-xl font-medium text-balance">
                {event.title}
              </h3>
              <div className="mt-auto flex flex-col gap-1 text-sm font-medium">
                <span>{event.time}</span>
                <span>{event.location}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
