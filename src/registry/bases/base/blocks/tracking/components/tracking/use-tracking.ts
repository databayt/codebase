"use client"

import * as React from "react"

import { isNewer } from "./logic"
import type { ReadResult, Snapshot } from "./types"

/** The newest of what the app passed and what calls have answered. */
export function useSnapshot(given: Snapshot) {
  const [seen, setSeen] = React.useState(given)
  if (isNewer(given, seen)) setSeen(given)
  const accept = React.useCallback(
    (next: Snapshot) => setSeen((now) => (next.item.id === now.item.id && isNewer(next, now) ? next : now)),
    []
  )
  return [isNewer(given, seen) ? given : seen, accept] as const
}

/** The server's time now, counted on from its last reading. Null until mounted. */
export function useServerNow(serverNow: string) {
  const [now, setNow] = React.useState<number | null>(null)
  React.useEffect(() => {
    const server = Date.parse(serverNow)
    const at = performance.now()
    const tick = () => setNow(server + performance.now() - at)
    const first = window.setTimeout(tick, 0)
    const every = window.setInterval(tick, 5000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(every)
    }
  }, [serverNow])
  return now
}

/**
 * Asks again every `seconds`, one call at a time. It stops while the tab is hidden
 * and waits twice as long after each failure, up to five minutes.
 */
export function usePolling(
  read: (() => Promise<ReadResult>) | null,
  seconds: number,
  onRead: (result: Snapshot) => boolean
) {
  const [state, setState] = React.useState({ failed: false, busy: false })
  const latest = React.useRef({ read, onRead })
  React.useLayoutEffect(() => {
    latest.current = { read, onRead }
  })
  const now = React.useRef(() => {})
  const on = !!read

  React.useEffect(() => {
    if (!on) return
    let timer = 0
    let failures = 0
    let running = false
    let stopped = false
    const wait = () => {
      window.clearTimeout(timer)
      if (stopped || document.hidden) return
      const every = Math.max(1, seconds) * 1000
      timer = window.setTimeout(run, Math.min(every * 2 ** failures, Math.max(every, 300_000)))
    }
    async function run() {
      if (running || stopped) return
      window.clearTimeout(timer)
      running = true
      setState((s) => ({ ...s, busy: true }))
      let good = false
      try {
        const result = await latest.current.read!()
        good = !stopped && result.ok && latest.current.onRead(result)
      } catch {
        good = false
      }
      running = false
      if (stopped) return
      failures = good ? 0 : failures + 1
      setState({ failed: !good, busy: false })
      wait()
    }
    const seen = () => (document.hidden ? window.clearTimeout(timer) : void run())
    now.current = () => void run()
    document.addEventListener("visibilitychange", seen)
    wait()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", seen)
    }
  }, [on, seconds])

  return { ...state, failed: on && state.failed, refresh: () => now.current() }
}
