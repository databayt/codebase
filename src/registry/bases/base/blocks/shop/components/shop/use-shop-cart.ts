"use client"

import * as React from "react"

import { parseCart, subtractLines, type CartData, type CartLine } from "./catalog"

/** After this long a retry counts as a new order. */
const ATTEMPT_TTL = 60 * 60 * 1000
const EMPTY: CartData = { lines: [], attempt: null, settled: [] }
const stores = new Map<string, ReturnType<typeof createStore>>()

// Memory is the working copy and localStorage mirrors it. Each change starts
// from what is stored, so a second tab is not overwritten with stale lines.
function createStore(key: string) {
  let raw: string | null = null
  let data = EMPTY
  let broken = false
  const listeners = new Set<() => void>()

  function read() {
    if (broken) return data
    try {
      const next = localStorage.getItem(key)
      if (next !== raw) {
        raw = next
        data = parseCart(next)
      }
    } catch {
      broken = true
    }
    return data
  }

  function update(change: (current: CartData) => CartData) {
    const current = read()
    const next = change(current)
    if (next === current) return
    data = next.lines.length ? next : { ...next, attempt: null }
    if (!broken) {
      try {
        const text = JSON.stringify({ v: 1, ...data })
        localStorage.setItem(key, text)
        raw = text
      } catch {
        // Blocked or full: the cart still works but will not survive a reload.
        broken = true
      }
    }
    listeners.forEach((listener) => listener())
  }

  function subscribe(listener: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener()
    }
    listeners.add(listener)
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener("storage", onStorage)
    }
  }

  return { read, update, subscribe }
}

// randomUUID is missing on plain http.
function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}

const never = () => () => {}

export function useShopCart(storageKey: string) {
  let store = stores.get(storageKey)
  if (!store) stores.set(storageKey, (store = createStore(storageKey)))

  const data = React.useSyncExternalStore(store.subscribe, store.read, () => EMPTY)
  const ready = React.useSyncExternalStore(never, () => true, () => false)
  const { read, update } = store

  return {
    ready,
    lines: data.lines,
    read: () => read().lines,
    setLines(change: (lines: CartLine[]) => CartLine[]) {
      update((current) => ({ ...current, lines: change(current.lines) }))
    },
    /** The same idempotency key until the signature changes. */
    takeKey(sig: string) {
      let key = ""
      update((current) => {
        const last = current.attempt
        const retry = last && last.sig === sig && Date.now() - last.at < ATTEMPT_TTL
        key = retry ? last.key : newKey()
        return { ...current, attempt: { key, sig, at: Date.now() } }
      })
      return key
    },
    /** The order went through. Safe to call twice for one key, from two tabs. */
    settle(key: string, sent: CartLine[]) {
      update((current) =>
        current.settled.includes(key)
          ? current
          : {
              lines: subtractLines(current.lines, sent),
              attempt: null,
              settled: [...current.settled, key].slice(-5),
            }
      )
    },
  }
}
