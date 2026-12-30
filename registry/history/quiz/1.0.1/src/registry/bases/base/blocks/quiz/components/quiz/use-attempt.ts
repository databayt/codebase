"use client"

import * as React from "react"

import type {
  QuizAnswer,
  QuizAnswers,
  QuizResult,
  QuizSaveRequest,
  QuizSaveResult,
  QuizSubmitRequest,
  QuizSubmitResult,
} from "./types"

export type SaveState = { state: "idle" | "saving" | "saved" | "failed"; error?: string }
export type SubmitState = {
  phase: "open" | "sending" | "done"
  expired: boolean
  failed: boolean
  error?: string
  result?: QuizResult
}

const DELAYS = [2000, 4000, 8000, 16000, 30000]

type Options = {
  quizId: string
  answers: QuizAnswers
  send: (id: string, value?: QuizAnswer) => QuizAnswer | null
  onSave: (request: QuizSaveRequest) => Promise<QuizSaveResult>
  onSubmit: (request: QuizSubmitRequest) => Promise<QuizSubmitResult>
}

// randomUUID is missing on plain http.
const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

/**
 * One attempt. Saves and the submit go out one at a time; an answer changed
 * while its save is on the way stays unsaved and is sent again.
 */
export function useAttempt(options: Options) {
  const [values, setValues] = React.useState(options.answers)
  const [save, setSave] = React.useState<SaveState>({ state: "idle" })
  const [submit, setSubmit] = React.useState<SubmitState>({ phase: "open", expired: false, failed: false })

  const box = React.useRef({
    values: options.answers,
    seen: options.answers,
    dirty: new Map<string, number>(),
    /** Every value sent from here, to know an echo of it when it comes back. */
    sent: new Map<string, Set<string>>(),
    version: 0,
    saving: null as Promise<void> | null,
    phase: "open" as SubmitState["phase"],
    expired: false,
    key: "",
    saveTimer: 0,
    sendTimer: 0,
    saveTries: 0,
    sendTries: 0,
    alive: true,
  })
  const latest = React.useRef(options)
  React.useEffect(() => {
    latest.current = options
  })

  function schedule(ms: number) {
    window.clearTimeout(box.current.saveTimer)
    box.current.saveTimer = window.setTimeout(flush, ms)
  }

  async function run() {
    const now = box.current
    while (now.dirty.size) {
      const batch = [...now.dirty]
      setSave({ state: "saving" })
      const answers = Object.fromEntries(
        batch.map(([id]) => [id, latest.current.send(id, now.values[id])])
      )
      for (const id of Object.keys(answers)) {
        now.sent.set(id, (now.sent.get(id) ?? new Set()).add(JSON.stringify(answers[id])))
      }
      let result: QuizSaveResult
      try {
        result = await latest.current.onSave({ quizId: latest.current.quizId, answers })
      } catch {
        result = { ok: false }
      }
      if (!now.alive) break
      if (!result.ok) {
        setSave({ state: "failed", error: result.error })
        const delay = DELAYS[now.saveTries++]
        if (delay && now.phase === "open") schedule(delay)
        break
      }
      now.saveTries = 0
      for (const [id, version] of batch) if (now.dirty.get(id) === version) now.dirty.delete(id)
      if (!now.dirty.size) setSave({ state: "saved" })
      if (now.phase !== "open") break
    }
    now.saving = null
  }

  function flush() {
    const now = box.current
    window.clearTimeout(now.saveTimer)
    if (!now.saving && now.dirty.size && now.phase === "open" && !now.expired) now.saving = run()
  }

  async function finish(reason: "manual" | "time") {
    const now = box.current
    if (now.phase !== "open") return
    now.phase = "sending"
    window.clearTimeout(now.saveTimer)
    window.clearTimeout(now.sendTimer)
    setSubmit((s) => ({ ...s, phase: "sending", failed: false, error: undefined }))
    now.key ||= newKey()

    // Let a save on the way settle, and when time ran out send what is left.
    // A save that never answers must not hold the attempt back.
    if (!now.saving && reason === "time" && now.dirty.size) now.saving = run()
    if (now.saving) await Promise.race([now.saving, new Promise((done) => setTimeout(done, 5000))])
    if (!now.alive) return

    const answers: QuizAnswers = {}
    for (const id of Object.keys(now.values)) {
      const value = latest.current.send(id, now.values[id])
      if (value !== null) answers[id] = value
    }
    let result: QuizSubmitResult
    try {
      result = await latest.current.onSubmit({
        quizId: latest.current.quizId,
        answers,
        idempotencyKey: now.key,
        reason,
      })
    } catch {
      result = { ok: false }
    }
    if (!now.alive) return
    if (result.ok) {
      now.phase = "done"
      now.dirty.clear()
      setSubmit((s) => ({ ...s, phase: "done", result: result.result }))
      return
    }
    now.phase = "open"
    const { error } = result
    setSubmit((s) => ({ ...s, phase: "open", failed: true, error }))
    if (now.expired) {
      const delay = DELAYS[now.sendTries++]
      if (delay) now.sendTimer = window.setTimeout(() => void finish("time"), delay)
    } else flush()
  }

  function change(id: string, value: QuizAnswer, typed: boolean) {
    const now = box.current
    if (now.phase !== "open" || now.expired) return
    now.values = { ...now.values, [id]: value }
    now.dirty.set(id, ++now.version)
    now.saveTries = 0
    setValues(now.values)
    setSave((s) => (s.state === "saved" ? { state: "idle" } : s))
    schedule(typed ? 900 : 0)
  }

  /**
   * New answers from the app win, except over ones not yet saved here. A value
   * once sent from here is an echo, maybe of an older save: it changes nothing.
   */
  function adopt(theirs: QuizAnswers) {
    const now = box.current
    const next = { ...now.values }
    let changed = false
    for (const id of new Set([...Object.keys(theirs), ...Object.keys(now.seen)])) {
      if (JSON.stringify(theirs[id]) === JSON.stringify(now.seen[id]) || now.dirty.has(id)) continue
      if (now.sent.get(id)?.has(JSON.stringify(theirs[id] ?? null))) continue
      if (theirs[id] === undefined) delete next[id]
      else next[id] = theirs[id]
      changed = true
    }
    now.seen = theirs
    if (!changed) return
    now.values = next
    setValues(next)
  }

  function expire() {
    const now = box.current
    if (now.expired || now.phase === "done") return
    now.expired = true
    setSubmit((s) => ({ ...s, expired: true }))
    void finish("time")
  }

  /** Try again now: the connection is back, or the person asked. */
  function retry() {
    const now = box.current
    now.saveTries = 0
    now.sendTries = 0
    if (now.expired) void finish("time")
    else flush()
  }

  const seen = JSON.stringify(options.answers)
  React.useEffect(() => {
    const timer = window.setTimeout(() => adopt(latest.current.answers), 0)
    return () => window.clearTimeout(timer)
  }, [seen])

  React.useEffect(() => {
    const now = box.current
    now.alive = true
    const online = () => retry()
    const hidden = () => document.visibilityState === "hidden" && flush()
    const leave = (event: BeforeUnloadEvent) => {
      if (now.dirty.size && now.phase !== "done") event.preventDefault()
    }
    window.addEventListener("online", online)
    window.addEventListener("beforeunload", leave)
    document.addEventListener("visibilitychange", hidden)
    return () => {
      window.removeEventListener("online", online)
      window.removeEventListener("beforeunload", leave)
      document.removeEventListener("visibilitychange", hidden)
      // Leaving the page in the app: send what is still waiting.
      flush()
      now.alive = false
      window.clearTimeout(now.sendTimer)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { values, save, submit, change, finish, expire, retry }
}

/**
 * Milliseconds left, or null without a limit and before the first tick. Only
 * the gap between the two server instants is used, so a wrong device clock
 * changes nothing.
 */
export function useCountdown(endsAt: string | null | undefined, serverNow: string | undefined, onEnd: () => void) {
  const [left, setLeft] = React.useState<number | null>(null)
  const end = React.useRef(onEnd)
  React.useEffect(() => {
    end.current = onEnd
  })
  React.useEffect(() => {
    const total = Date.parse(endsAt ?? "") - Date.parse(serverNow ?? "")
    if (Number.isNaN(total)) return
    const wall = Date.now()
    const steady = performance.now()
    function tick() {
      // One clock stops while a device sleeps, the other can be set by hand.
      const passed = Math.max(Date.now() - wall, performance.now() - steady)
      const next = Math.max(0, total - passed)
      setLeft(Math.ceil(next / 1000) * 1000)
      if (!next) end.current()
    }
    const first = window.setTimeout(tick, 0)
    const every = window.setInterval(tick, 500)
    document.addEventListener("visibilitychange", tick)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(every)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [endsAt, serverNow])
  return endsAt && serverNow ? left : null
}
