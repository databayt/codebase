"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  EventCalendar,
  type CalendarEvent,
  type CalendarRange,
  type EventInput,
} from "@/registry/bases/base/blocks/event-calendar/components/event-calendar"

const TITLES = {
  en: ["Pottery class", "Delivery window", "Garden visit", "Film evening", "Repair drop-off", "Open day", "Street market"],
  ar: ["ورشة الفخار", "موعد التوصيل", "زيارة الحديقة", "أمسية سينمائية", "تسليم للصيانة", "يوم مفتوح", "سوق الحي"],
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 500))

const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10)

/** Fills whatever range is asked for, so the preview is never empty. */
function sample(range: CalendarRange, titles: string[]): CalendarEvent[] {
  const events: CalendarEvent[] = []
  for (let day = range.firstDay; day <= range.lastDay; day = shift(day, 1)) {
    const n = Math.round(Date.parse(day) / 86_400_000)
    const timed = (slot: number, from: string, to: string) =>
      events.push({
        id: `${day}-${slot}`,
        title: titles[(n + slot) % 6],
        start: `${day}T${from}:00Z`,
        end: `${day}T${to}:00Z`,
      })
    if (n % 3 === 0) timed(0, "09:00", "10:30")
    if (n % 6 === 0) timed(1, "10:00", "11:00")
    if (n % 5 === 2) timed(2, "14:00", "15:00")
    if (n % 11 === 4) {
      events.push({ id: `${day}-all`, title: titles[6], start: day, end: shift(day, 1), allDay: true })
    }
  }
  return events
}

export default function EventCalendarDemo() {
  const params = useParams<{ lang?: string }>()
  const titles = TITLES[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database.
  const changes = React.useRef(new Map<string, CalendarEvent | null>())
  const count = React.useRef(0)

  async function loadEvents(range: CalendarRange) {
    await pause()
    const events = new Map(sample(range, titles).map((event) => [event.id, event]))
    for (const [id, event] of changes.current) {
      if (event) events.set(id, event)
      else events.delete(id)
    }
    return { ok: true as const, events: [...events.values()] }
  }

  async function put(id: string, input: EventInput) {
    await pause()
    const event = { ...input, id }
    changes.current.set(id, event)
    return { ok: true as const, event }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <EventCalendar
        timeZone="UTC"
        loadEvents={loadEvents}
        createEvent={(input) => put(`new-${(count.current += 1)}`, input)}
        updateEvent={put}
        deleteEvent={async (id) => {
          await pause()
          changes.current.set(id, null)
          return { ok: true }
        }}
      />
    </div>
  )
}
