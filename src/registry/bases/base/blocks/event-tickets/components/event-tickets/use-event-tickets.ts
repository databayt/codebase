"use client"

import * as React from "react"

import { newKey } from "./format"
import { checkBuyer, mostOf, phoneDigits, saleState, type BuyerErrors } from "./rules"
import type {
  Buyer,
  EventInfo,
  HoldRequest,
  HoldResult,
  IssuedTicket,
  OrderRequest,
  OrderResult,
  TicketType,
} from "./types"

export type UseEventTicketsOptions = {
  event: EventInfo
  tickets: TicketType[]
  /** Your clock when you rendered, so that sale windows do not trust the device. */
  now?: string
  hold: (request: HoldRequest) => Promise<HoldResult>
  order: (request: OrderRequest) => Promise<OrderResult>
  /** Called when the buyer lets a hold go. */
  release?: (holdId: string) => unknown
}

/** `left` is what remains by your clock; the two marks say when it was taken. */
type Item = { type: TicketType; quantity: number }
type Hold = { id: string; items: Item[]; left: number; wall: number; steady: number }

export type Notice = { kind: "holdFailed" | "orderFailed" | "soldOut" | "unknown"; message?: string }

type Done = { orderId: string; tickets: IssuedTicket[] }

type State = {
  eventId: string
  /** Moves on when another event takes this one's place. */
  epoch: number
  step: "choose" | "details" | "done"
  quantities: Record<string, number>
  buyer: Buyer
  names: Record<string, string>
  errors: BuyerErrors
  hold: Hold | null
  /** A hold request with no answer: sent again as it was until the choice changes. */
  unheard: { picks: string; request: HoldRequest; items: Item[] } | null
  busy: "" | "hold" | "order"
  /** The hold ran out. Kept apart from `notice`, which may say something else. */
  expired: boolean
  notice: Notice | null
  done: Done | null
  /** What a refusal said remains, and the app's figures it was said about. */
  left: Record<string, { left: number; seen: number | undefined }>
}

const fresh = (
  eventId: string,
  epoch: number,
  buyer: Buyer = { name: "", email: "", phone: "" }
): State => ({
  eventId,
  epoch,
  step: "choose",
  quantities: {},
  buyer,
  names: {},
  errors: {},
  hold: null,
  unheard: null,
  busy: "",
  expired: false,
  notice: null,
  done: null,
  left: {},
})

/**
 * The time on your clock, ticking. A device set wrong changes nothing when you
 * say what time it is; without that, the device clock is all there is.
 */
function useNow(server: string | undefined) {
  const [now, setNow] = React.useState<number | null>(() => (server ? Date.parse(server) : null))
  React.useEffect(() => {
    const offset = server ? Date.parse(server) - Date.now() : 0
    const tick = () => setNow(Date.now() + offset)
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [server])
  return now
}

// The longer of the two counts: one stops while a device sleeps, the other can be reset.
const remaining = (hold: Hold) =>
  hold.left - Math.max(performance.now() - hold.steady, Date.now() - hold.wall, 0)

export function useEventTickets(options: UseEventTicketsOptions) {
  const { event } = options
  const [state, setState] = React.useState(() => fresh(event.id, 0))
  if (state.eventId !== event.id) setState(fresh(event.id, state.epoch + 1))
  const { epoch } = state
  const patch = (change: Partial<State>) => setState((now) => ({ ...now, ...change }))

  const now = useNow(options.now)

  // A figure from a refusal holds until the app's own figure changes.
  const types = options.tickets.map((type) => {
    const said = state.left[type.id]
    return said && said.seen === type.left ? { ...type, left: said.left } : type
  })
  const chosen: Item[] = types.flatMap((type) => {
    const open = saleState(type, now) === "open"
    const quantity = open ? Math.min(state.quantities[type.id] ?? 0, mostOf(type)) : 0
    return quantity > 0 ? [{ type, quantity }] : []
  })
  // Once held, the tickets are ours: a figure for what remains may no longer
  // count them, so it must not shrink the order.
  const asItNow = (list: Item[]) =>
    list.map(({ type, quantity }) => ({ type: types.find((t) => t.id === type.id) ?? type, quantity }))
  // The user's choice as made. A refreshed figure does not change it.
  const picks = JSON.stringify(state.quantities)
  // A hold that may exist already: your figures may count it as gone.
  const unheard = state.unheard?.picks === picks ? state.unheard : null
  const items =
    state.step === "details" && state.hold
      ? asItNow(state.hold.items)
      : unheard
        ? asItNow(unheard.items)
        : chosen
  const total = items.reduce((sum, item) => sum + item.type.price * item.quantity, 0)
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  /** One entry per ticket; the key keeps a typed name with its place. */
  const places = items.flatMap((item) =>
    Array.from({ length: item.quantity }, (_, i) => ({
      key: `${item.type.id}:${i}`,
      type: item.type,
      number: i + 1,
    }))
  )

  const [left, setLeft] = React.useState<number | null>(null)
  const held = state.hold
  React.useEffect(() => {
    if (!held) return
    const tick = () => setLeft(remaining(held))
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 500)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [held])

  const { expired } = state
  const unknown = state.notice?.kind === "unknown"
  // While an order's fate is unknown the server decides, not this countdown.
  if (held && left !== null && left <= 0 && !state.busy && !unknown && !expired) {
    if (state.step === "details") patch({ expired: true })
  }

  const latest = React.useRef({ epoch, picks })
  React.useLayoutEffect(() => {
    latest.current = { epoch, picks }
  })
  // The epoch with a call in the air, so a replaced event is not held up.
  const running = React.useRef(-1)
  /** An order with no answer: sent again exactly as it was. */
  const pending = React.useRef<OrderRequest | null>(null)

  /** The hold runs out by itself, so a release that fails is nobody's problem here. */
  async function letGo(holdId: string) {
    try {
      await options.release?.(holdId)
    } catch {
      // Nothing to tell the buyer.
    }
  }

  // The key of an unanswered order lives on this page only.
  const unsettled = state.busy === "order" || unknown
  React.useEffect(() => {
    if (!unsettled) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsettled])

  function refusedLeft(change: Record<string, number> | undefined) {
    const said: State["left"] = {}
    for (const [id, figure] of Object.entries(change ?? {})) {
      said[id] = { left: figure, seen: options.tickets.find((t) => t.id === id)?.left }
    }
    return said
  }

  async function takeHold() {
    if (running.current === epoch || !items.length) return
    const asked = { epoch, picks }
    const request = unheard?.request ?? {
      eventId: event.id,
      items: items.map((item) => ({ ticketId: item.type.id, quantity: item.quantity })),
      idempotencyKey: newKey(),
    }
    running.current = epoch
    patch({ busy: "hold", notice: null })
    const wall = Date.now()
    const steady = performance.now()
    let result: HoldResult
    try {
      result = await options.hold(request)
    } catch {
      if (latest.current.epoch !== asked.epoch) return
      running.current = -1
      // No answer: asking again the same way cannot take a second hold.
      patch({ busy: "", unheard: { picks, request, items }, notice: { kind: "holdFailed" } })
      return
    }
    const gone = latest.current.epoch !== asked.epoch
    // Answered for a choice that has since changed: give it back.
    if (gone || latest.current.picks !== asked.picks) {
      if (result.ok) void letGo(result.holdId)
      if (gone) return
      running.current = -1
      patch({ busy: "", unheard: null })
      return
    }
    running.current = -1
    if (!result.ok) {
      const soldOut = result.soldOut || !!result.left
      setState((s) => ({
        ...s,
        busy: "",
        unheard: null,
        step: soldOut ? "choose" : s.step,
        hold: soldOut ? null : s.hold,
        expired: soldOut ? false : s.expired,
        left: { ...s.left, ...refusedLeft(result.left) },
        notice: { kind: soldOut ? "soldOut" : "holdFailed", message: result.error },
      }))
      return
    }
    setLeft(null)
    patch({
      busy: "",
      unheard: null,
      step: "details",
      expired: false,
      notice: null,
      hold: {
        id: result.holdId,
        items,
        left: Date.parse(result.holdUntil) - Date.parse(result.now),
        wall,
        steady,
      },
    })
  }

  /** Returns the field at fault, when there is one. */
  async function placeOrder(): Promise<keyof Buyer | undefined> {
    if (running.current === epoch || !state.hold) return
    let request = unknown ? pending.current : null
    if (!request) {
      if (expired) return
      const errors = checkBuyer(state.buyer)
      patch({ errors })
      const wrong = Object.keys(errors)[0] as keyof Buyer | undefined
      if (wrong) return wrong
      // The clock ran out between two ticks.
      if (remaining(state.hold) <= 0) return void patch({ expired: true })
      const phone = state.buyer.phone.trim()
      request = {
        eventId: event.id,
        holdId: state.hold.id,
        buyer: {
          name: state.buyer.name.trim(),
          email: state.buyer.email.trim(),
          phone: phone && phoneDigits(phone),
        },
        tickets: places.map((place) => ({
          ticketId: place.type.id,
          name: (state.names[place.key] ?? "").trim(),
        })),
        shownTotal: total,
        idempotencyKey: newKey(),
      }
    }
    pending.current = request
    const asked = epoch
    running.current = asked
    patch({ busy: "order", notice: unknown ? state.notice : null })
    let result: OrderResult
    try {
      result = await options.order(request)
    } catch {
      if (latest.current.epoch !== asked) return
      running.current = -1
      patch({ busy: "", notice: { kind: "unknown" } })
      return
    }
    if (latest.current.epoch !== asked) return
    pending.current = null
    running.current = -1
    if (result.ok) {
      const { orderId, tickets } = result
      patch({ busy: "", step: "done", hold: null, notice: null, done: { orderId, tickets } })
      return
    }
    const { error, left: gone } = result
    const soldOut = result.soldOut || !!gone
    const ranOut = !!result.expired
    setState((s) => ({
      ...s,
      busy: "",
      step: soldOut ? "choose" : s.step,
      hold: soldOut ? null : s.hold,
      expired: soldOut ? false : ranOut,
      left: { ...s.left, ...refusedLeft(gone) },
      notice: soldOut
        ? { kind: "soldOut", message: error }
        : ranOut
          ? null
          : { kind: "orderFailed", message: error },
    }))
  }

  return {
    ...state,
    types,
    items,
    places,
    total,
    count,
    now,
    remaining: left,
    unknown,
    takeHold,
    placeOrder,
    setQuantity(id: string, quantity: number) {
      setState((s) => ({ ...s, quantities: { ...s.quantities, [id]: quantity }, notice: null }))
    },
    setBuyer(field: keyof Buyer, value: string) {
      setState((s) => ({
        ...s,
        buyer: { ...s.buyer, [field]: value },
        errors: { ...s.errors, [field]: undefined },
      }))
    },
    setName(key: string, value: string) {
      setState((s) => ({ ...s, names: { ...s.names, [key]: value } }))
    },
    back() {
      // Not while an order is out, or its fate is unknown.
      if (running.current === epoch || unknown) return
      if (state.hold && !expired) void letGo(state.hold.id)
      patch({ step: "choose", hold: null, expired: false, notice: null })
    },
    again: () => setState(fresh(event.id, epoch, state.buyer)),
  }
}
