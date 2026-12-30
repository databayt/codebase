"use client"

import * as React from "react"

import { parseCart, subtractLines, type CartData, type CartLine } from "./cart"

/** A retry after this long is treated as a new order, not the same one. */
const ATTEMPT_TTL = 60 * 60 * 1000

const EMPTY: CartData = { lines: [], attempt: null, settled: [] }

type Store = ReturnType<typeof createStore>
const stores = new Map<string, Store>()

// Memory is the working copy and localStorage mirrors it. Every change starts
// from what is stored, so a second tab cannot overwrite this one with stale lines.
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
        const text = JSON.stringify(data)
        localStorage.setItem(key, text)
        raw = text
      } catch {
        // Blocked or full: the cart still works, it just will not survive a reload.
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

// randomUUID is missing on plain http, such as a tablet on a local network.
function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
  return hex.replace(/(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-")
}

const never = () => () => {}

export function useOrderCart(storageKey: string) {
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
    /** The idempotency key for this order: the same one until the signature changes. */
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
