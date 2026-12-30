"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { TrackingStrings } from "./dictionary"
import { cleanCode } from "./logic"
import type { ReadResult, Snapshot } from "./types"

export function TrackingLookup({
  onLookup,
  onFound,
  focus,
  t,
}: {
  onLookup: (code: string) => Promise<ReadResult>
  onFound: (snapshot: Snapshot) => void
  /** Set when the reader came back from a result, so the field takes the focus. */
  focus: boolean
  t: TrackingStrings
}) {
  const [code, setCode] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  const input = React.useRef<HTMLInputElement>(null)
  const typed = React.useRef("")
  const inFlight = React.useRef(false)

  React.useEffect(() => {
    if (focus) input.current?.focus()
  }, [focus])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (inFlight.current) return
    const asked = typed.current
    const clean = cleanCode(asked)
    if (!clean) return setError(t.lookupEmpty)
    inFlight.current = true
    setBusy(true)
    setError("")
    let said = ""
    let found: Snapshot | null = null
    try {
      const result = await onLookup(clean)
      // One sentence for every refusal, so it cannot tell a missing code from somebody else's.
      if (result.ok) found = result
      else said = t.lookupNothing
    } catch {
      said = t.lookupFailed
    }
    inFlight.current = false
    setBusy(false)
    // An answer about a code since changed belongs to nothing on screen.
    if (typed.current !== asked) return
    if (found) onFound(found)
    else setError(said)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
      <div className="text-lg font-semibold">{t.lookupTitle}</div>
      <label className="text-sm" htmlFor="tracking-code">{t.lookupLabel}</label>
      <div className="flex gap-2">
        <Input ref={input} id="tracking-code" dir="ltr" autoComplete="off" maxLength={64} className="h-11 min-w-0 flex-1"
          value={code}
          aria-invalid={!!error}
          onKeyDown={(e) => e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229) && e.preventDefault()}
          onChange={(event) => {
            typed.current = event.target.value
            setCode(event.target.value)
            setError("")
          }}
        />
        <Button type="submit" className="h-11" aria-disabled={busy}>{busy ? t.looking : t.lookup}</Button>
      </div>
      {error && <p role="alert" className="text-destructive m-0 text-sm">{error}</p>}
    </form>
  )
}
