"use client"

import * as React from "react"

import { newKey } from "./logic"
import type { DocumentRecord, ReviewRequest, SkipRequest, UploadRequest, WriteResult } from "./types"

export type Actions = {
  onUpload?: (request: UploadRequest) => Promise<WriteResult>
  onSkip?: (request: SkipRequest) => Promise<WriteResult>
  onReview?: (request: ReviewRequest) => Promise<WriteResult>
}

export type Change =
  | { type: "upload"; file: File; expiresOn: string }
  | { type: "skip"; reason: string | null }
  | { type: "review"; verdict: "accept" | "refuse"; reason: string }

export type Problem = { type: "lost" } | { type: "beaten" } | { type: "refused"; error?: string }
/** `gone`: the screen had moved on to someone else when the answer came. */
export type Outcome = ({ type: "done"; record: DocumentRecord } | Problem) & { gone?: boolean }

/** Whether a record already holds what was sent: an earlier answer was lost. */
function holds(record: DocumentRecord, change: Change) {
  if (change.type === "upload")
    return record.review !== "refused" && record.file?.name === change.file.name && record.file.size === change.file.size && (record.expiresOn ?? "") === change.expiresOn
  if (change.type === "skip") return (record.skipped?.reason ?? null) === change.reason
  return record.review === (change.verdict === "accept" ? "accepted" : "refused") && (change.verdict === "accept" || record.reason === change.reason)
}

const without = <T,>(all: Record<string, T>, id: string) => {
  const next = { ...all }
  delete next[id]
  return next
}

export function useChecklist(subjectId: string, records: DocumentRecord[], actions: Actions) {
  /** The newest version seen of each record, and whether the app has listed it. */
  const [known, setKnown] = React.useState<Record<string, { record: DocumentRecord; listed: boolean }>>({})
  const [busy, setBusy] = React.useState<Record<string, { progress: number; upload: boolean }>>({})
  const [problems, setProblems] = React.useState<Record<string, Problem>>({})

  const given = new Map(records.map((r) => [r.requirementId, r]))
  // The app's data wins unless it is older than something already seen.
  const record = (id: string) => {
    const theirs = given.get(id)
    const mine = known[id]?.record
    return theirs && theirs.version >= (mine?.version ?? 0) ? theirs : mine
  }
  const fresh = records.filter((r) => {
    const seen = known[r.requirementId]
    return !seen || r.version > seen.record.version || (!seen.listed && r.version === seen.record.version)
  })
  // A record the app listed and no longer does has been removed.
  const removed = Object.keys(known).filter((id) => known[id].listed && !given.has(id))
  if (fresh.length || removed.length)
    setKnown((all) => {
      const next = { ...all }
      for (const r of fresh) next[r.requirementId] = { record: r, listed: true }
      for (const id of removed) delete next[id]
      return next
    })

  const latest = React.useRef({ record, actions })
  React.useLayoutEffect(() => {
    latest.current = { record, actions }
  })

  const running = React.useRef(new Map<string, AbortController>())
  const keys = React.useRef(new Map<string, { sig: string; key: string }>())
  const fileIds = React.useRef(new WeakMap<File, number>())
  const fileCount = React.useRef(0)
  const alive = React.useRef(true)
  React.useEffect(() => {
    alive.current = true
    const controllers = running.current
    return () => {
      alive.current = false
      controllers.forEach((controller) => controller.abort())
    }
  }, [])

  // The key belongs to one exact change, so new data cannot turn a retry into a second record.
  function keyFor(id: string, change: Change) {
    let what = ""
    if (change.type === "upload") {
      if (!fileIds.current.has(change.file)) fileIds.current.set(change.file, ++fileCount.current)
      what = JSON.stringify([fileIds.current.get(change.file), change.expiresOn])
    } else what = JSON.stringify(change)
    const sig = `${change.type}:${what}`
    const kept = keys.current.get(id)
    if (kept?.sig === sig) return kept.key
    const key = newKey()
    keys.current.set(id, { sig, key })
    return key
  }

  async function run(id: string, change: Change): Promise<Outcome | null> {
    if (running.current.has(id)) return null
    const { onUpload, onSkip, onReview } = latest.current.actions
    const controller = new AbortController()
    running.current.set(id, controller)
    const upload = change.type === "upload"
    setBusy((all) => ({ ...all, [id]: { progress: 0, upload } }))
    setProblems((all) => without(all, id))
    const base = { subjectId, requirementId: id, version: latest.current.record(id)?.version ?? 0, idempotencyKey: keyFor(id, change) }
    // Anything from a stopped attempt is ignored.
    const current = () => running.current.get(id) === controller

    let result: WriteResult | undefined
    try {
      if (change.type === "upload")
        result = await onUpload?.({
          ...base,
          file: change.file,
          expiresOn: change.expiresOn || undefined,
          signal: controller.signal,
          onProgress: (fraction) => {
            if (current() && alive.current && Number.isFinite(fraction))
              setBusy((all) => ({ ...all, [id]: { progress: Math.min(1, Math.max(0, fraction)), upload } }))
          },
        })
      else if (change.type === "skip") result = await onSkip?.({ ...base, reason: change.reason })
      else result = await onReview?.({ ...base, verdict: change.verdict, reason: change.reason })
    } catch {
      result = undefined
    }
    if (!current()) return null
    running.current.delete(id)

    let outcome: Outcome
    if (!result) outcome = { type: "lost" }
    else if (result.ok) outcome = { type: "done", record: result.record }
    else if (result.conflict) outcome = holds(result.record, change) ? { type: "done", record: result.record } : { type: "beaten" }
    else outcome = { type: "refused", error: result.error }
    // After a switch to another person there is no screen to update, only something to say.
    if (!alive.current) return { ...outcome, gone: true }

    if (result) {
      keys.current.delete(id)
      if (result.ok || result.conflict) {
        const theirs = result.record
        setKnown((all) => (all[id] && all[id].record.version >= theirs.version ? all : { ...all, [id]: { record: theirs, listed: all[id]?.listed ?? false } }))
      }
    }
    setBusy((all) => without(all, id))
    if (outcome.type !== "done") {
      const problem = outcome
      setProblems((all) => ({ ...all, [id]: problem }))
    }
    return outcome
  }

  function stop(id: string) {
    running.current.get(id)?.abort()
    running.current.delete(id)
    setBusy((all) => without(all, id))
  }

  const forget = (id: string) => setProblems((all) => without(all, id))

  return { record, busy, problems, run, stop, forget }
}
