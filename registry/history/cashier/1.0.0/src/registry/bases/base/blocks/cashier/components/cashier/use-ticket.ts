"use client"

import * as React from "react"

import { EMPTY_TICKET, parseTicket, type Ticket } from "./ticket"

type Store = ReturnType<typeof createStore>
const stores = new Map<string, Store>()

// Memory is the working copy. sessionStorage keeps a half-rung ticket through a
// reload, and each tab (each till) has its own.
function createStore(storageKey: string) {
  let ticket: Ticket | null = null
  const listeners = new Set<() => void>()

  function read() {
    if (!ticket) {
      try {
        ticket = parseTicket(sessionStorage.getItem(storageKey))
      } catch {
        ticket = EMPTY_TICKET
      }
    }
    return ticket
  }

  function write(next: Ticket) {
    ticket = next
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // Blocked or full: the till still works, it just will not survive a reload.
    }
    listeners.forEach((listener) => listener())
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }

  return { read, write, subscribe }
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

export function useTicket(storageKey: string) {
  let store = stores.get(storageKey)
  if (!store) stores.set(storageKey, (store = createStore(storageKey)))

  const ticket = React.useSyncExternalStore(store.subscribe, store.read, () => EMPTY_TICKET)
  const ready = React.useSyncExternalStore(never, () => true, () => false)
  const { read, write } = store

  return {
    ticket,
    ready,
    read,
    /** A changed ticket is a new sale, so the next charge gets a new key. */
    edit(patch: Partial<Omit<Ticket, "key">>) {
      write({ ...read(), ...patch, key: null })
    },
    /** The same key on every retry until the ticket changes. */
    takeKey() {
      const current = read()
      if (current.key) return current.key
      const key = newKey()
      write({ ...current, key })
      return key
    },
    clear() {
      write(EMPTY_TICKET)
    },
  }
}
