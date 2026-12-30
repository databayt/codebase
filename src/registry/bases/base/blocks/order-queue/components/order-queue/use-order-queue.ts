"use client"

import * as React from "react"

import { arrange, markItem, sameSlots, time, type Hold, type Slot } from "./board"
import type { CancelRequest, ChangeResult, ItemRequest, MoveRequest, Order } from "./types"

type Step =
  | { kind: "move"; from: string; to: string }
  | { kind: "item"; itemId: string; done: boolean }
  | { kind: "cancel"; reason: string }

/** What this screen knows better than the data it was last given. */
type Known = { version: number; order: Order | null }

export type Problem = { type: "conflict" } | { type: "failed"; error?: string }

type Data = {
  known: Record<string, Known>
  queued: Record<string, Step[]>
  holds: Record<string, Hold>
  problems: Record<string, Problem>
}

export type QueueActions = {
  onMove: (request: MoveRequest) => Promise<ChangeResult>
  onItem: (request: ItemRequest) => Promise<ChangeResult>
  onCancel: (request: CancelRequest) => Promise<ChangeResult>
}

const without = <T,>(record: Record<string, T>, key: string) => {
  const next = { ...record }
  delete next[key]
  return next
}

function merge(orders: Order[], known: Data["known"]) {
  const list: Order[] = []
  for (const order of orders) {
    const mine = known[order.id]
    if (!mine || mine.version <= order.version) list.push(order)
    else if (mine.order) list.push(mine.order)
  }
  return list
}

type Options = QueueActions & {
  orders: Order[]
  serverNow: string
  /** Milliseconds a moved card stays put, with Undo. */
  holdFor: number
}

export function useOrderQueue({ orders, serverNow, holdFor, onMove, onItem, onCancel }: Options) {
  // An answer older than one already shown is dropped whole.
  const [accepted, setAccepted] = React.useState({ orders, serverNow })
  if (
    (accepted.orders !== orders || accepted.serverNow !== serverNow) &&
    time(serverNow) >= time(accepted.serverNow)
  ) {
    setAccepted({ orders, serverNow })
  }

  const [data, setData] = React.useState<Data>({ known: {}, queued: {}, holds: {}, problems: {} })
  // The queues run outside render, so they read and write their own copy.
  const store = React.useRef(data)
  const patch = React.useCallback((change: (now: Data) => Data) => {
    store.current = change(store.current)
    setData(store.current)
  }, [])

  const latest = React.useRef({ orders: accepted.orders, onMove, onItem, onCancel, holdFor })
  React.useLayoutEffect(() => {
    latest.current = { orders: accepted.orders, onMove, onItem, onCancel, holdFor }
  })

  // Once the app's data catches up, the local record is history.
  React.useEffect(() => {
    const done = accepted.orders.filter((o) => {
      const mine = store.current.known[o.id]
      return mine && mine.version <= o.version
    })
    if (done.length) patch((now) => ({ ...now, known: done.reduce((all, o) => without(all, o.id), now.known) }))
  }, [accepted.orders, patch])

  const confirmed = merge(accepted.orders, data.known)
  const shown = confirmed.map((order) =>
    (data.queued[order.id] ?? []).reduce(
      (now, step) =>
        step.kind === "move"
          ? { ...now, stage: step.to }
          : step.kind === "item"
            ? { ...now, items: markItem(now.items, step.itemId, step.done) }
            : now,
      order
    )
  )

  const [slots, setSlots] = React.useState<Slot[]>(() => arrange([], shown, {}))
  const next = arrange(slots, shown, data.holds)
  if (!sameSlots(next, slots)) setSlots(next)

  const running = React.useRef(new Set<string>())
  async function run(id: string) {
    running.current.add(id)
    while (store.current.queued[id]?.length) {
      const step = store.current.queued[id][0]
      const order = merge(latest.current.orders, store.current.known).find((o) => o.id === id)
      const finish = (change: (now: Data) => Data = (now) => now) =>
        patch((now) => {
          const rest = now.queued[id]?.slice(1) ?? []
          return change({ ...now, queued: rest.length ? { ...now.queued, [id]: rest } : without(now.queued, id) })
        })
      const giveUp = (problem: Problem | null, extra: (now: Data) => Data = (now) => now) =>
        patch((now) =>
          extra({
            ...now,
            queued: without(now.queued, id),
            holds: without(now.holds, id),
            problems: problem ? { ...now.problems, [id]: problem } : now.problems,
          })
        )

      if (!order) {
        giveUp(null)
        break
      }
      // The stage it was pressed from is gone: sending it now would skip one.
      if (step.kind === "move" && order.stage !== step.from) {
        if (order.stage === step.to) finish()
        else giveUp({ type: "conflict" })
        continue
      }

      let result: ChangeResult
      try {
        const version = order.version
        result =
          step.kind === "move"
            ? await latest.current.onMove({ id, version, to: step.to })
            : step.kind === "item"
              ? await latest.current.onItem({ id, version, itemId: step.itemId, done: step.done })
              : await latest.current.onCancel({ id, version, reason: step.reason })
      } catch {
        result = { ok: false }
      }

      if (result.ok) {
        const { version } = result
        const changed: Order | null =
          step.kind === "move"
            ? { ...order, version, stage: step.to }
            : step.kind === "item"
              ? { ...order, version, items: markItem(order.items, step.itemId, step.done) }
              : null
        finish((now) => {
          const known = { ...now.known, [id]: { version, order: changed } }
          if (step.kind !== "cancel") return { ...now, known }
          const at = performance.now()
          const hold = { column: order.stage, order, to: null, at, until: at + latest.current.holdFor }
          return { ...now, known, holds: { ...now.holds, [id]: hold } }
        })
      } else if (result.conflict) {
        const theirs = result.order
        giveUp({ type: "conflict" }, (now) => ({
          ...now,
          known: {
            ...now.known,
            [id]: theirs ? { version: theirs.version, order: theirs } : { version: order.version + 1, order: null },
          },
        }))
      } else {
        giveUp({ type: "failed", error: result.error })
      }
    }
    running.current.delete(id)
  }

  function push(id: string, step: Step, holds: (now: Data["holds"]) => Data["holds"] = (h) => h) {
    patch((now) => ({
      ...now,
      queued: { ...now.queued, [id]: [...(now.queued[id] ?? []), step] },
      holds: holds(now.holds),
      problems: without(now.problems, id),
    }))
    if (!running.current.has(id)) void run(id)
  }

  return {
    slots: next,
    holds: data.holds,
    problems: data.problems,
    busy: (id: string) => !!data.queued[id]?.length,
    cancelling: (id: string) => !!data.queued[id]?.some((step) => step.kind === "cancel"),
    working: Object.keys(data.queued).length > 0,
    move(order: Order, to: string) {
      if (store.current.holds[order.id]) return
      const at = performance.now()
      const hold = { column: order.stage, order, to, at, until: at + holdFor }
      push(order.id, { kind: "move", from: order.stage, to }, (h) => ({ ...h, [order.id]: hold }))
    },
    undo(id: string) {
      const hold = store.current.holds[id]
      if (!hold?.to) return
      push(id, { kind: "move", from: hold.to, to: hold.column }, (h) => without(h, id))
    },
    item(order: Order, itemId: string, done: boolean) {
      if (store.current.queued[order.id]?.some((j) => j.kind === "item" && j.itemId === itemId)) return
      push(order.id, { kind: "item", itemId, done })
    },
    cancel(order: Order, reason: string) {
      if (store.current.queued[order.id]?.some((j) => j.kind === "cancel")) return
      push(order.id, { kind: "cancel", reason })
    },
    /** Lets go of cards whose moment is over, and names them. */
    expire(now: number): Slot[] {
      const gone: Slot[] = []
      for (const [id, hold] of Object.entries(store.current.holds)) {
        if (hold.until > now || store.current.queued[id]) continue
        gone.push(...slots.filter((s) => s.id === id && s.column === hold.column))
        patch((data) => ({ ...data, holds: without(data.holds, id) }))
      }
      // Stamped here because a render may not read the clock.
      let stamped = false
      const rest = slots
        .filter((slot) => {
          if (slot.left?.until !== undefined && slot.left.until <= now) {
            gone.push(slot)
            return false
          }
          return !gone.some((g) => g.id === slot.id && g.column === slot.column)
        })
        .map((slot) => {
          if (!slot.left || slot.left.until !== undefined) return slot
          stamped = true
          return { ...slot, left: { ...slot.left, until: now + holdFor } }
        })
      if (gone.length || stamped) setSlots(rest)
      return gone
    },
  }
}
