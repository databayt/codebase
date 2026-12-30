"use client"

import * as React from "react"

import { addDays, dayOf, dayStart, usableSlots, type CalendarDay, type Slot } from "./time"

export type BookingResource = {
  id: string
  name: string
  description?: string
  /** Whole minor units. Shown to the customer, never charged by the block. */
  price?: number
}

export type SlotQuery = {
  resourceId: string
  day: CalendarDay
  timeZone: string
  /** The instants that open and close the day in that zone. */
  from: string
  to: string
}

export type SlotsResult = { ok: true; slots: Slot[] } | { ok: false; error?: string }

export type BookingDetails = { name: string; email: string; phone: string; note: string }

export type BookingRequest = BookingDetails & {
  /** Store it with the booking: a repeat must return that booking, not make another. */
  idempotencyKey: string
  resourceId: string
  start: string
  end: string
  /** What the customer was shown. Compare it, never charge it. */
  shownPrice?: number
}

export type ConfirmResult =
  | { ok: true; reference?: string }
  /** `taken` means the slot is no longer free: the block reloads the day. */
  | { ok: false; error?: string; taken?: boolean }

export type UseBookingOptions = {
  resources: BookingResource[]
  /** IANA name of the zone the bookings happen in, such as `Europe/London`. */
  timeZone: string
  loadSlots: (query: SlotQuery) => Promise<SlotsResult>
  confirm: (request: BookingRequest) => Promise<ConfirmResult>
  /** How far ahead a day can be picked. */
  daysAhead?: number
}

export type DetailProblem = "needName" | "needContact" | "badEmail" | "badPhone"
export type DetailErrors = Partial<Record<keyof BookingDetails, DetailProblem>>

/** Accepts Arabic and Persian digits and the usual punctuation. */
export function checkDetails(details: BookingDetails): DetailErrors {
  const errors: DetailErrors = {}
  const email = details.email.trim()
  const phone = details.phone.trim()
  if (!details.name.trim()) errors.name = "needName"
  if (!email && !phone) errors.email = "needContact"
  const at = email.indexOf("@")
  const dot = email.lastIndexOf(".")
  if (email && (at < 1 || dot < at + 2 || dot === email.length - 1 || /\s/.test(email))) {
    errors.email = "badEmail"
  }
  if (phone && !/^\+?\d{6,15}$/.test(phoneDigits(phone))) errors.phone = "badPhone"
  return errors
}

export const phoneDigits = (raw: string) =>
  raw.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf)).replace(/[\s().-]/g, "")

// randomUUID is missing on plain http, such as a tablet on a local network.
function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("")
}

type Loaded = {
  status: "idle" | "loading" | "ready" | "error"
  resourceId: string
  slots: Slot[]
  error?: string
}

const IDLE: Loaded = { status: "idle", resourceId: "", slots: [] }
const EMPTY: BookingDetails = { name: "", email: "", phone: "", note: "" }
const never = () => () => {}

export function useBooking({
  resources,
  timeZone,
  loadSlots,
  confirm,
  daysAhead = 90,
}: UseBookingOptions) {
  // Null on the server and during hydration: the clock is only read in the browser.
  const today = React.useSyncExternalStore(
    never,
    () => dayOf(Date.now(), timeZone),
    () => null
  )
  const [step, setStep] = React.useState<"time" | "details" | "review" | "done">("time")
  const [picked, setPicked] = React.useState("")
  const [day, setDay] = React.useState<CalendarDay | null>(null)
  const [slot, setSlot] = React.useState<Slot | null>(null)
  const [loaded, setLoaded] = React.useState<Loaded>(IDLE)
  const [details, setDetails] = React.useState(EMPTY)
  const [errors, setErrors] = React.useState<DetailErrors>({})
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<{ taken: boolean; message?: string } | null>(null)
  const [reference, setReference] = React.useState<string>()
  const request = React.useRef(0)
  const sending = React.useRef(false)
  const keys = React.useRef(new Map<string, string>())

  const resource = resources.find((r) => r.id === picked) ?? resources[0]

  async function load(resourceId: string, on: CalendarDay, without?: string) {
    // Only the newest request may answer: an earlier day can arrive late.
    const mine = ++request.current
    setLoaded({ status: "loading", resourceId, slots: [] })
    let result: SlotsResult
    let slots: Slot[] = []
    try {
      result = await loadSlots({
        resourceId,
        day: on,
        timeZone,
        from: new Date(dayStart(on, timeZone)).toISOString(),
        to: new Date(dayStart(addDays(on, 1), timeZone)).toISOString(),
      })
      if (result.ok) {
        slots = usableSlots(result.slots, on, timeZone, Date.now())
        // A cached answer may still list the time the server has just refused.
        slots = slots.filter((s) => s.start !== without)
      }
    } catch {
      result = { ok: false }
    }
    if (mine !== request.current) return
    setLoaded(
      result.ok
        ? { status: "ready", resourceId, slots }
        : { status: "error", resourceId, slots: [], error: result.error }
    )
  }

  function chooseResource(id: string) {
    setPicked(id)
    setSlot(null)
    setFailure(null)
    if (day) void load(id, day)
  }

  function chooseDay(next: CalendarDay) {
    if (!resource) return
    // The same day again keeps the chosen time.
    if (next !== day) setSlot(null)
    setDay(next)
    setFailure(null)
    void load(resource.id, next)
  }

  function chooseSlot(next: Slot) {
    setSlot(next)
    setFailure(null)
  }

  function edit(key: keyof BookingDetails, value: string) {
    setDetails((current) => ({ ...current, [key]: value }))
    // One message covers both contact fields, so typing in either clears it.
    setErrors((current) => ({
      ...current,
      [key]: undefined,
      ...(current.email === "needContact" && key !== "name" && { email: undefined }),
    }))
  }

  /** Back to the times after a refusal, with the day loaded again. */
  function lose(start?: string) {
    setSlot(null)
    setFailure({ taken: true })
    setStep("time")
    if (resource && day) void load(resource.id, day, start)
  }

  async function submit() {
    if (sending.current || !resource || !slot) return
    if (!(Date.parse(slot.start) > Date.now())) return lose(slot.start)
    // The chosen resource left the list, so another one now stands in its place.
    if (loaded.resourceId !== resource.id) return lose()
    const payload = {
      resourceId: resource.id,
      start: slot.start,
      end: slot.end,
      name: details.name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim() && phoneDigits(details.phone.trim()),
      note: details.note.trim(),
    }
    const signature = JSON.stringify(payload)
    const key = keys.current.get(signature) ?? newKey()
    keys.current.set(signature, key)
    sending.current = true
    setBusy(true)
    setFailure(null)
    let result: ConfirmResult
    try {
      result = await confirm({ ...payload, idempotencyKey: key, shownPrice: resource.price })
    } catch {
      result = { ok: false }
    }
    sending.current = false
    setBusy(false)
    if (result.ok) {
      keys.current.clear()
      setReference(result.reference)
      setStep("done")
    } else if (result.taken) {
      keys.current.delete(signature)
      lose(slot.start)
    } else setFailure({ taken: false, message: result.error })
  }

  return {
    today,
    lastDay: today && addDays(today, daysAhead),
    step,
    resource,
    day,
    slot,
    // Slots loaded for a resource that has since left the list are not shown.
    loaded: loaded.resourceId === resource?.id ? loaded : IDLE,
    details,
    errors,
    busy,
    failure,
    reference,
    chooseResource,
    chooseDay,
    chooseSlot,
    edit,
    submit,
    reload: () => resource && day && void load(resource.id, day),
    toTime() {
      setFailure(null)
      setStep("time")
    },
    toDetails() {
      if (!slot) return
      setFailure(null)
      setStep("details")
    },
    /** False when a field needs attention. */
    toReview() {
      const found = checkDetails(details)
      setErrors(found)
      if (Object.keys(found).length) return false
      setStep("review")
      return true
    },
    again() {
      setDay(null)
      setSlot(null)
      setLoaded(IDLE)
      setReference(undefined)
      setDetails((current) => ({ ...current, note: "" }))
      setStep("time")
    },
  }
}
