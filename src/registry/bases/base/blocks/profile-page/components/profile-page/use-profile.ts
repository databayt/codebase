"use client"

import * as React from "react"

import { clean, newKey, sameContent } from "./logic"
import type { Part, Profile, SaveRequest, SaveResult, UploadRequest, UploadResult } from "./types"

export type Draft = {
  /** The version the editing started from. */
  base: number
  value: Part
  /** What went out with saves that got no answer. */
  sent?: Part[]
  upload?: { file: File; progress: number; failed?: boolean; error?: string }
  /** Cancel was pressed once on changed text. */
  confirm?: boolean
}

export type Problem = { type: "lost" } | { type: "refused"; error?: string }
/** `gone`: another profile was on screen by the time the answer came. */
export type Outcome = ({ type: "done" } | { type: "beaten" } | Problem) & { gone?: boolean }

const without = <T,>(all: Record<string, T>, id: string) => {
  const next = { ...all }
  delete next[id]
  return next
}

export function useProfile(profile: Profile, onSave?: (request: SaveRequest) => Promise<SaveResult>, onUpload?: (request: UploadRequest) => Promise<UploadResult>) {
  /** The newest version seen of each part. */
  const [known, setKnown] = React.useState<Record<string, Part>>({})
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [busy, setBusy] = React.useState<Record<string, boolean>>({})
  const [problems, setProblems] = React.useState<Record<string, Problem>>({})

  const given = [profile.header, ...profile.sections]
  // The app's data wins unless it is older than something already seen.
  const parts = given.map((part) => (known[part.id] && known[part.id].version > part.version ? known[part.id] : part))
  const fresh = given.filter((p) => !known[p.id] || p.version > known[p.id].version)
  if (fresh.length) setKnown((all) => ({ ...all, ...Object.fromEntries(fresh.map((p) => [p.id, p])) }))

  const running = React.useRef(new Set<string>())
  const uploads = React.useRef(new Map<string, AbortController>())
  const keys = React.useRef(new WeakMap<File, string>())
  const alive = React.useRef(true)
  React.useEffect(() => {
    alive.current = true
    const controllers = uploads.current
    return () => {
      alive.current = false
      controllers.forEach((controller) => controller.abort())
    }
  }, [])

  /** The part as it now stands, when somebody else changed it since the editing began. */
  function newer(id: string) {
    const draft = drafts[id]
    const part = parts.find((p) => p.id === id)
    if (!draft || !part || part.version <= draft.base) return undefined
    // Our own words coming back with the app's data are not somebody else's change.
    return sameContent(part, draft.value) || draft.sent?.some((old) => sameContent(part, old)) ? undefined : part
  }

  const patch = (id: string, change: (draft: Draft) => Draft) => setDrafts((all) => (all[id] ? { ...all, [id]: change(all[id]) } : all))
  const forget = (id: string) => setProblems((all) => without(all, id))

  function edit(part: Part) {
    forget(part.id)
    setDrafts((all) => ({ ...all, [part.id]: { base: part.version, value: part } }))
  }

  function close(id: string) {
    uploads.current.get(id)?.abort()
    uploads.current.delete(id)
    forget(id)
    setDrafts((all) => without(all, id))
  }

  const change = (id: string, value: Part) => patch(id, (d) => ({ ...d, value, confirm: false }))
  const askDiscard = (id: string) => patch(id, (d) => ({ ...d, confirm: true }))

  /** After a change from elsewhere: go on from theirs, with my words or with theirs. */
  function rebase(part: Part, keepMine: boolean) {
    forget(part.id)
    patch(part.id, (d) => ({ base: part.version, value: keepMine ? d.value : part, upload: d.upload }))
  }

  async function save(id: string): Promise<Outcome | null> {
    const draft = drafts[id]
    if (!draft || !onSave || running.current.has(id)) return null
    running.current.add(id)
    setBusy((all) => ({ ...all, [id]: true }))
    forget(id)
    const version = newer(id) ? draft.base : Math.max(draft.base, parts.find((p) => p.id === id)?.version ?? 0)
    let sent = { ...clean(draft.value), version }
    let result: SaveResult | undefined
    for (let tries = 0; ; tries++) {
      try {
        result = await onSave({ profileId: profile.id, part: sent })
      } catch {
        result = undefined
      }
      // In the way is our own earlier save, whose answer was lost: go on from there.
      const current = result && !result.ok && result.conflict ? result.part : undefined
      if (!current || tries > 1 || sameContent(current, sent) || !draft.sent?.some((old) => sameContent(current, old))) break
      sent = { ...sent, version: current.version }
    }
    running.current.delete(id)
    let outcome: Outcome
    if (!result) outcome = { type: "lost" }
    // Our own words coming back mean an earlier answer was lost.
    else if (result.ok || (result.conflict && sameContent(result.part, sent))) outcome = { type: "done" }
    else if (result.conflict && result.part.version > version && !draft.sent?.some((old) => sameContent(result.part, old))) outcome = { type: "beaten" }
    else outcome = { type: "refused", error: result.conflict ? undefined : result.error }
    if (!alive.current) return { ...outcome, gone: true }

    setBusy((all) => without(all, id))
    if (result && (result.ok || result.conflict)) {
      const theirs = result.part
      setKnown((all) => (all[id] && all[id].version >= theirs.version ? all : { ...all, [id]: theirs }))
    }
    if (outcome.type === "done") setDrafts((all) => without(all, id))
    else if (outcome.type !== "beaten") {
      const problem = outcome
      setProblems((all) => ({ ...all, [id]: problem }))
      if (outcome.type === "lost") patch(id, (d) => ({ ...d, sent: [...(d.sent ?? []), sent] }))
    }
    return outcome
  }

  async function upload(id: string, file: File) {
    if (!onUpload) return
    uploads.current.get(id)?.abort()
    const controller = new AbortController()
    uploads.current.set(id, controller)
    // A replaced or cancelled file's answer is ignored.
    const current = () => uploads.current.get(id) === controller && alive.current
    // The same file picked for another try keeps its key.
    const key = keys.current.get(file) ?? newKey()
    keys.current.set(file, key)
    patch(id, (d) => ({ ...d, confirm: false, upload: { file, progress: 0 } }))
    let result: UploadResult
    try {
      result = await onUpload({
        profileId: profile.id,
        purpose: id === profile.header.id ? "photo" : "file",
        file,
        idempotencyKey: key,
        signal: controller.signal,
        onProgress: (fraction) => {
          if (current() && Number.isFinite(fraction)) patch(id, (d) => ({ ...d, upload: { file, progress: Math.min(1, Math.max(0, fraction)) } }))
        },
      })
    } catch {
      result = { ok: false }
    }
    if (!current()) return
    uploads.current.delete(id)
    patch(id, (d) => {
      if (!result.ok) return { ...d, upload: { file, progress: 0, failed: true, error: result.error } }
      const { id: fileId, url } = result
      const value =
        d.value.kind === "header" ? { ...d.value, photoUrl: url } : d.value.kind === "files" ? { ...d.value, files: [...d.value.files.filter((f) => f.id !== fileId), { id: fileId, name: file.name, url }] } : d.value
      return { ...d, value, upload: undefined }
    })
  }

  function dropUpload(id: string) {
    uploads.current.get(id)?.abort()
    uploads.current.delete(id)
    patch(id, (d) => ({ ...d, upload: undefined }))
  }

  return { parts, drafts, busy, problems, newer, edit, close, change, askDiscard, rebase, save, upload, dropUpload }
}
