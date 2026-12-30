"use client"

import * as React from "react"

import { contentOf, currentAnswers, newKey } from "./logic"
import type { Application, ApplyRequest, ApplyResult, Opening, UploadRequest, UploadResult } from "./types"

export type Fields = Omit<ApplyRequest, "idempotencyKey" | "consent" | "openingId" | "fileId" | "note" | "answers">

/** What was typed for one opening. */
export type Draft = {
  note: string
  answers: Record<string, string>
  consent: boolean
  file?: { file: File; state: "sending" | "done" | "failed"; progress: number; fileId?: string; error?: string }
}

export const EMPTY_DRAFT: Draft = { note: "", answers: {}, consent: false }

export type ApplyProblem = { type: "lost" } | { type: "refused"; error?: string }

export function useApply(applications: Application[], onUpload: (request: UploadRequest) => Promise<UploadResult>, onApply: (request: ApplyRequest) => Promise<ApplyResult>) {
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [sent, setSent] = React.useState<Record<string, Application>>({})
  const [sending, setSending] = React.useState<ReadonlySet<string>>(new Set())
  const [problems, setProblems] = React.useState<Record<string, ApplyProblem | undefined>>({})
  /** The opening as it read when the server called it closed: changed data from the app wins. */
  const [shut, setShut] = React.useState<Record<string, string>>({})

  // Once the app lists an application itself, the local record is history.
  const caughtUp = Object.keys(sent).filter((id) => applications.some((a) => a.openingId === id))
  if (caughtUp.length) setSent((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !caughtUp.includes(id))))

  const running = React.useRef(new Set<string>())
  const keys = React.useRef(new Map<string, { sig: string; key: string }>())
  const uploads = React.useRef(new Map<string, AbortController>())
  React.useEffect(() => {
    const controllers = uploads.current
    return () => controllers.forEach((controller) => controller.abort())
  }, [])

  const patch = (id: string, change: Partial<Draft>) => setDrafts((all) => ({ ...all, [id]: { ...EMPTY_DRAFT, ...all[id], ...change } }))

  function stopUpload(id: string) {
    uploads.current.get(id)?.abort()
    uploads.current.delete(id)
    patch(id, { file: undefined })
  }

  async function upload(id: string, file: File) {
    uploads.current.get(id)?.abort()
    const controller = new AbortController()
    uploads.current.set(id, controller)
    // A replaced or removed file's answer is ignored.
    const current = () => uploads.current.get(id) === controller
    patch(id, { file: { file, state: "sending", progress: 0 } })
    let result: UploadResult
    try {
      result = await onUpload({
        openingId: id,
        file,
        signal: controller.signal,
        onProgress: (fraction) => {
          if (current() && Number.isFinite(fraction)) patch(id, { file: { file, state: "sending", progress: Math.min(1, Math.max(0, fraction)) } })
        },
      })
    } catch {
      result = { ok: false }
    }
    if (!current()) return
    uploads.current.delete(id)
    patch(id, { file: result.ok ? { file, state: "done", progress: 1, fileId: result.fileId } : { file, state: "failed", progress: 0, error: result.error } })
  }

  async function apply(opening: Opening, fields: Fields): Promise<ApplyResult | "lost" | null> {
    const id = opening.id
    if (running.current.has(id)) return null
    running.current.add(id)
    setSending(new Set(running.current))
    setProblems((all) => ({ ...all, [id]: undefined }))
    const draft = drafts[id] ?? EMPTY_DRAFT
    const body = { openingId: id, ...fields, note: draft.note.trim(), answers: currentAnswers(opening.questions, draft.answers), fileId: draft.file?.fileId ?? null, consent: true as const }
    // One key for one exact application: the same words again reuse it, changed words do not.
    const sig = JSON.stringify(body)
    let kept = keys.current.get(id)
    if (kept?.sig !== sig) keys.current.set(id, (kept = { sig, key: newKey() }))

    let result: ApplyResult | undefined
    try {
      result = await onApply({ ...body, idempotencyKey: kept.key })
    } catch {
      result = undefined
    }
    running.current.delete(id)
    setSending(new Set(running.current))
    if (!result) {
      setProblems((all) => ({ ...all, [id]: { type: "lost" } }))
      return "lost"
    }
    keys.current.delete(id)
    if (result.ok || result.reason === "already") {
      const { application } = result
      setSent((all) => ({ ...all, [id]: application }))
      setDrafts((all) => ({ ...all, [id]: EMPTY_DRAFT }))
    } else if (result.reason === "closed") setShut((all) => ({ ...all, [id]: contentOf(opening) }))
    else {
      const { error } = result
      setProblems((all) => ({ ...all, [id]: { type: "refused", error } }))
    }
    return result
  }

  return { drafts, sent, sending, problems, shut, patch, upload, stopUpload, apply }
}
