"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import type { TrackingStrings } from "./dictionary"
import { newKey } from "./logic"
import type { ChangeResult, ProblemRequest, ReachRequest, Snapshot, TrackingItem } from "./types"

export type OperatorActions = {
  onReach?: (request: ReachRequest) => Promise<ChangeResult>
  onProblem?: (request: ProblemRequest) => Promise<ChangeResult>
}

type Call = { kind: "reach"; request: ReachRequest } | { kind: "problem"; request: ProblemRequest }

export function TrackingOperator({
  item,
  onReach,
  onProblem,
  accept,
  onLost,
  t,
}: OperatorActions & {
  item: TrackingItem
  accept: (next: Snapshot) => void
  /** A call ended without a yes after this item had left the screen. */
  onLost: (code: string) => void
  t: TrackingStrings
}) {
  const [confirming, setConfirming] = React.useState<{ id: string; name: string } | null>(null)
  const [reason, setReason] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [kept, setKept] = React.useState<Call | null>(null)
  const [message, setMessage] = React.useState<{ text: string; bad?: boolean } | null>(null)
  const [focusOn, setFocusOn] = React.useState<{ slot: string } | null>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const inFlight = React.useRef(false)
  const alive = React.useRef(true)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  React.useEffect(() => {
    if (focusOn) root.current?.querySelector<HTMLElement>(`[data-slot=${focusOn.slot}]`)?.focus()
  }, [focusOn])
  const unsent = busy || !!reason.trim()
  React.useEffect(() => {
    if (!unsent) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [unsent])

  // A held Enter would answer the question it has only just opened.
  const once = (event: React.KeyboardEvent) => event.repeat && event.preventDefault()
  const next = item.stops.find((stop) => !stop.reachedAt)
  const reached = (from: TrackingItem, id: string) => !!from.stops.find((stop) => stop.id === id)?.reachedAt
  // Data that arrived since shows the kept change as done: nothing left to retry.
  const retry = kept && !(kept.kind === "reach" && reached(item, kept.request.stopId)) ? kept : null

  async function send(call: Call) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setKept(call)
    setMessage(null)
    let result: ChangeResult
    try {
      result = call.kind === "reach" ? await onReach!(call.request) : await onProblem!(call.request)
    } catch {
      result = { ok: false }
    }
    inFlight.current = false
    if (!alive.current) {
      if (!result.ok) onLost(item.code)
      return
    }
    setBusy(false)
    if (!result.ok && !result.conflict) return setMessage({ text: result.error || t.failed, bad: true })
    accept(result)
    setKept(null)
    // What is said is what the server holds now, not what was pressed.
    const stored =
      call.kind === "reach"
        ? reached(result.item, call.request.stopId) && t.reached
        : result.item.problem?.reason === call.request.reason && t.reported
    if (stored && call.kind === "problem") setReason((now) => (now.trim() === call.request.reason ? "" : now))
    setMessage({ text: stored || (result.ok ? t.notRecorded : t.changed), bad: !stored })
  }

  function reach() {
    const stop = confirming!
    setConfirming(null)
    setFocusOn({ slot: "tracking-operator-title" })
    // Only the stop that was asked about, and only while it is still the next one.
    if (next?.id !== stop.id) return setMessage({ text: t.changed, bad: true })
    const same = kept?.kind === "reach" && kept.request.stopId === stop.id
    void send(
      same ? kept : { kind: "reach", request: { id: item.id, version: item.version, stopId: stop.id, idempotencyKey: newKey() } }
    )
  }

  function report() {
    if (inFlight.current) return
    const text = reason.trim()
    if (!text) return setMessage({ text: t.needReason, bad: true })
    const same = kept?.kind === "problem" && kept.request.reason === text
    void send(
      same ? kept : { kind: "problem", request: { id: item.id, version: item.version, reason: text, idempotencyKey: newKey() } }
    )
  }

  return (
    <div ref={root} data-slot="tracking-operator" className="flex flex-col gap-2 rounded-lg border p-3">
      <div data-slot="tracking-operator-title" tabIndex={-1} className="text-sm font-semibold">{t.operator}</div>
      {onReach && confirming && (
        <div data-slot="tracking-confirm" className="flex flex-wrap items-center gap-2">
          <span className="w-full text-sm wrap-anywhere">{t.confirmReach} <bdi className="font-medium">{confirming.name}</bdi></span>
          <Button type="button" onKeyDown={once} onClick={reach}>{t.confirm}</Button>
          <Button type="button" variant="outline" data-slot="tracking-cancel" onKeyDown={once} onClick={() => {
            setConfirming(null)
            setFocusOn({ slot: "tracking-reach" })
          }}>{t.cancel}</Button>
        </div>
      )}
      {onReach && !confirming && next && (
        <Button type="button" className="h-auto min-h-11 max-w-full shrink self-start whitespace-normal wrap-anywhere"
          data-slot="tracking-reach" aria-disabled={busy} onKeyDown={once}
          onClick={() => {
            if (inFlight.current) return
            setConfirming({ id: next.id, name: next.name })
            setFocusOn({ slot: "tracking-cancel" })
          }}
        >
          {t.reach}: <bdi>{next.name}</bdi>
        </Button>
      )}
      {onProblem && (
        <>
          <label className="text-sm" htmlFor={`problem-${item.id}`}>{t.reason}</label>
          <Textarea id={`problem-${item.id}`} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />
          <Button type="button" variant="outline" className="h-11 self-start" data-slot="tracking-report" aria-disabled={busy} onClick={report}>
            {t.report}
          </Button>
        </>
      )}
      <p role="status" className="text-muted-foreground m-0 text-sm empty:hidden">
        {busy ? t.sending : message && !message.bad ? message.text : ""}
      </p>
      {message?.bad && !busy && <p role="alert" className="text-destructive m-0 text-sm"><bdi>{message.text}</bdi></p>}
      {retry && (
        <Button type="button" variant="outline" className="self-start" aria-disabled={busy} onClick={() => {
          setFocusOn({ slot: "tracking-operator-title" })
          void send(retry)
        }}>{t.retry}</Button>
      )}
    </div>
  )
}
