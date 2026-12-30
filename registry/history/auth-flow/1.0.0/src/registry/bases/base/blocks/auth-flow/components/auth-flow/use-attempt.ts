"use client"

import * as React from "react"

type Answer = { ok: boolean; error?: string; code?: boolean }

/**
 * One call at a time for one view. A double click sends once, and an answer that
 * arrives after the view has been left is dropped.
 */
export function useAttempt() {
  const [busy, setBusy] = React.useState<string | null>(null)
  const [error, setError] = React.useState("")
  const sending = React.useRef(false)
  const here = React.useRef(true)
  React.useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])

  async function run(
    name: string,
    call: () => void | Promise<void | Answer>,
    then: (answer: Answer | void) => void
  ) {
    if (sending.current) return
    sending.current = true
    setBusy(name)
    setError("")
    let answer: Answer | void
    try {
      answer = await call()
    } catch {
      answer = { ok: false }
    }
    sending.current = false
    if (!here.current) return
    setBusy(null)
    then(answer)
  }

  return { busy, error, setError, run }
}
