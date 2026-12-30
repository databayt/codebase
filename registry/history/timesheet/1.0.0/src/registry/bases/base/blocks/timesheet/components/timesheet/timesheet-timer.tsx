"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"

import type { TimesheetStrings } from "./dictionary"
import { formatTime } from "./time"
import type { SheetResult, StartRequest, StartResult, StopRequest, TimesheetTask, Timer } from "./types"
import { newKey } from "./use-timesheet"

export type TimerProps = {
  /** The running timer as the app knows it. */
  timer?: Timer | null
  /** The server's clock, for counting the elapsed time. */
  serverNow?: string
  onStartTimer?: (request: StartRequest) => Promise<StartResult>
  onStopTimer?: (request: StopRequest) => Promise<SheetResult>
}

const signature = (timer?: Timer | null) => (timer ? `${timer.taskId}|${timer.startedAt}` : "")

export function TimesheetTimer({
  timer = null, serverNow, onStartTimer, onStopTimer, onSheet, tasks, lang, t,
}: TimerProps & {
  onSheet: (result: SheetResult & { ok: true }) => void
  tasks: TimesheetTask[]
  lang: string
  t: TimesheetStrings
}) {
  // What this screen heard last. A change in the app's own timer replaces it.
  const [known, setKnown] = React.useState({ from: signature(timer), timer })
  if (known.from !== signature(timer)) setKnown({ from: signature(timer), timer })
  const running = known.timer

  const [choice, setChoice] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const [elapsed, setElapsed] = React.useState<number | null>(null)
  const inFlight = React.useRef(false)
  const key = React.useRef({ for: "", value: "" })

  // The app's timer has moved on, so an old press must not be replayed.
  const theirs = signature(timer)
  React.useEffect(() => {
    key.current.for = ""
  }, [theirs])

  React.useEffect(() => {
    if (!running || !serverNow) return
    const server = Date.parse(serverNow)
    const at = performance.now()
    const tick = () => {
      const minutes = Math.floor((server + performance.now() - at - Date.parse(running.startedAt)) / 60_000)
      setElapsed(Number.isFinite(minutes) ? Math.max(0, minutes) : null)
    }
    const first = window.setTimeout(tick, 0)
    const every = window.setInterval(tick, 5000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(every)
    }
  }, [running, serverNow])

  if (!onStartTimer || !onStopTimer) return null

  async function press() {
    if (inFlight.current) return
    if (!running && !choice) return setMessage(t.pickFirst)
    // The same press retried keeps its key.
    const what = running ? signature(running) : `start ${choice}`
    if (key.current.for !== what) key.current = { for: what, value: newKey() }
    inFlight.current = true
    setBusy(true)
    setMessage("")
    try {
      if (running) {
        const result = await onStopTimer!({ ...running, idempotencyKey: key.current.value })
        if (result.ok || result.conflict) onSheet({ ok: true, sheet: result.sheet })
        if (result.ok) {
          key.current.for = ""
          setKnown((now) => ({ ...now, timer: null }))
          setElapsed(null)
          setMessage(t.timerStopped)
        } else setMessage((!result.conflict && result.error) || t.timerFailed)
      } else {
        const result = await onStartTimer!({ taskId: choice, idempotencyKey: key.current.value })
        if (result.ok) {
          key.current.for = ""
          setKnown((now) => ({ ...now, timer: result.timer }))
          setMessage(t.timerStarted)
        } else setMessage(result.error || t.timerFailed)
      }
    } catch {
      setMessage(t.timerFailed)
    }
    inFlight.current = false
    setBusy(false)
  }

  const task = tasks.find((item) => item.id === running?.taskId)
  return (
    <div data-slot="timesheet-timer" className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
      <span className="text-sm font-medium">{t.timer}</span>
      {running ? (
        <span className="min-w-0 flex-1 text-sm">
          {t.running}: <bdi>{task ? [task.project, task.task].filter(Boolean).join(" · ") : t.unknownTask}</bdi>
          {elapsed !== null && (
            <span className="ms-2 font-semibold tabular-nums" aria-label={`${t.elapsed} ${formatTime(elapsed, lang)}`}>
              <bdi>{formatTime(elapsed, lang)}</bdi>
            </span>
          )}
        </span>
      ) : (
        <select
          aria-label={`${t.timer}: ${t.choose}`}
          className="border-input bg-background h-11 min-w-0 flex-1 rounded-md border px-2 text-sm" value={choice}
          onChange={(event) => setChoice(event.target.value)}
        >
          <option value="">{t.choose}</option>
          {tasks.map((item) => (
            <option key={item.id} value={item.id}>{[item.project, item.task].filter(Boolean).join(" · ")}</option>
          ))}
        </select>
      )}
      <Button type="button" className="h-11" variant={running ? "default" : "outline"} aria-disabled={busy} onClick={press}>
        {busy ? (running ? t.stopping : t.starting) : running ? t.stop : t.start}
      </Button>
      <p role="status" className="text-muted-foreground m-0 w-full text-sm empty:hidden">{message}</p>
    </div>
  )
}
