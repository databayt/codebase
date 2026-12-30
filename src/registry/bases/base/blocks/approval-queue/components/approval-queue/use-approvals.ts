"use client"

import * as React from "react"

import { decidable, newKey } from "./logic"
import type { ApprovalRequest, ApprovalStatus, Decision, DecisionRequest, DecisionResult } from "./types"

export type Problem = { type: "beaten"; request: ApprovalRequest } | { type: "lost" } | { type: "refused"; error?: string }
export type Outcome = { type: "done"; request: ApprovalRequest } | { type: "skipped"; request?: ApprovalRequest } | Problem

export type BatchRow = { id: string; title: string; state: "waiting" | "done" | "failed" | "skipped"; status?: ApprovalStatus; note?: string }
export type Batch = { decision: Decision; reason: string; running: boolean; rows: BatchRow[] }

const merge = (requests: ApprovalRequest[], known: Record<string, ApprovalRequest>) =>
  requests.map((request) => {
    const mine = known[request.id]
    return mine && mine.version > request.version ? mine : request
  })

export function useApprovals(
  requests: ApprovalRequest[],
  me: string,
  onDecide: (request: DecisionRequest) => Promise<DecisionResult>
) {
  const [known, setKnown] = React.useState<Record<string, ApprovalRequest>>({})
  const [busy, setBusy] = React.useState<ReadonlySet<string>>(new Set())
  const [problems, setProblems] = React.useState<Record<string, Problem>>({})
  const [unanswered, setUnanswered] = React.useState<string[]>([])
  const [batch, setBatch] = React.useState<Batch | null>(null)
  const list = merge(requests, known)

  // Once the app's data catches up, the local record is history.
  const caughtUp = requests.filter((r) => known[r.id] && known[r.id].version <= r.version)
  if (caughtUp.length) {
    setKnown((all) => {
      const next = { ...all }
      for (const request of caughtUp) delete next[request.id]
      return next
    })
  }

  // Calls outlive renders: they read the newest data and keys from here.
  const latest = React.useRef({ requests, known, onDecide })
  React.useLayoutEffect(() => {
    latest.current = { requests, known, onDecide }
  })
  const running = React.useRef(new Set<string>())
  const keys = React.useRef(new Map<string, string>())
  const current = (id: string) => merge(latest.current.requests, latest.current.known).find((r) => r.id === id)

  async function decide(id: string, decision: Decision, reason: string): Promise<Outcome | null> {
    if (running.current.has(id)) return null
    const request = current(id)
    if (!request || !decidable(request, me)) return { type: "skipped", request }
    running.current.add(id)
    setBusy(new Set(running.current))
    setProblems((all) => {
      const next = { ...all }
      delete next[id]
      return next
    })
    // One key per attempt, by request alone: it must outlive a refresh of the data.
    const key = keys.current.get(id) ?? newKey()
    keys.current.set(id, key)

    let result: DecisionResult | null
    try {
      result = await latest.current.onDecide({ id, version: request.version, decision, reason, idempotencyKey: key })
    } catch {
      result = null
    }
    running.current.delete(id)
    setBusy(new Set(running.current))

    let outcome: Problem | { type: "done"; request: ApprovalRequest }
    if (!result) outcome = { type: "lost" }
    else {
      keys.current.delete(id)
      if (result.ok) outcome = { type: "done", request: result.request }
      else if (result.conflict) outcome = { type: "beaten", request: result.request }
      else outcome = { type: "refused", error: result.error }
      if (result.ok || result.conflict) {
        const theirs = result.request
        latest.current.known = { ...latest.current.known, [id]: theirs }
        setKnown((all) => ({ ...all, [id]: theirs }))
      }
    }
    setUnanswered([...keys.current.keys()])
    if (outcome.type !== "done") {
      const problem = outcome
      setProblems((all) => ({ ...all, [id]: problem }))
    }
    return outcome
  }

  const batchRunning = React.useRef(false)
  /** One call per request, one after another, so each has its own answer. */
  async function send(decision: Decision, reason: string, rows: BatchRow[], notes: (o: Outcome) => string) {
    if (batchRunning.current) return
    batchRunning.current = true
    let all = rows.map((row): BatchRow => (row.state === "failed" ? { ...row, state: "waiting", note: undefined } : row))
    setBatch({ decision, reason, running: true, rows: all })
    for (const row of all) {
      if (row.state !== "waiting") continue
      const outcome = await decide(row.id, decision, reason)
      const state = !outcome ? "failed" : outcome.type === "done" ? "done" : outcome.type === "lost" || outcome.type === "refused" ? "failed" : "skipped"
      const status = outcome?.type === "done" ? outcome.request.status : undefined
      all = all.map((other) => (other.id === row.id ? { ...other, state, status, note: outcome ? notes(outcome) : undefined } : other))
      setBatch({ decision, reason, running: true, rows: all })
    }
    batchRunning.current = false
    setBatch({ decision, reason, running: false, rows: all })
  }

  return {
    list,
    busy,
    problems,
    batch,
    unanswered,
    decide,
    send,
    closeBatch: () => setBatch(null),
  }
}
