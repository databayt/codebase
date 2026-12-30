"use client"

import * as React from "react"

import { echoed, settle, type Pending } from "./logic"
import type {
  Attachment,
  Message,
  OutgoingMessage,
  Result,
  SendResult,
  UploadResult,
} from "./types"

export type DraftFile = {
  key: string
  file: File
  state: "uploading" | "done" | "failed"
  attachment?: Attachment
  error?: string
}

export type Draft = { text: string; replyTo?: string; files: DraftFile[] }

const EMPTY: Draft = { text: "", files: [] }

const newId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export type UseMessengerOptions = {
  messages: Message[]
  send: (message: OutgoingMessage) => Promise<SendResult>
  remove?: (conversationId: string, messageId: string) => Promise<Result>
  upload?: (file: File, conversationId: string) => Promise<UploadResult>
}

/**
 * Drafts, the outbox and deletions.
 *
 * - One draft per conversation, so switching never moves text to someone else.
 * - A send keeps one client id for good; a retry is the same message.
 * - An entry leaves the outbox the moment props carry it, and never returns.
 */
export function useMessenger({ messages, send, remove, upload }: UseMessengerOptions) {
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [outbox, setOutbox] = React.useState<Pending[]>([])
  const [deleted, setDeleted] = React.useState<ReadonlySet<string>>(new Set())
  const [deleting, setDeleting] = React.useState<Record<string, "busy" | "failed">>({})
  const flying = React.useRef(new Set<string>())

  // Adjusted while rendering, so a stale entry is never painted beside its echo.
  if (outbox.some((entry) => echoed(entry, messages))) {
    setOutbox(outbox.filter((entry) => !echoed(entry, messages)))
  }

  const draftOf = (id: string) => drafts[id] ?? EMPTY

  function edit(id: string, change: (draft: Draft) => Draft) {
    setDrafts((all) => ({ ...all, [id]: change(all[id] ?? EMPTY) }))
  }

  const editFile = (id: string, key: string, patch: Partial<DraftFile>) =>
    edit(id, (draft) => ({
      ...draft,
      files: draft.files.map((f) => (f.key === key ? { ...f, ...patch } : f)),
    }))

  async function runUpload(conversationId: string, key: string, file: File) {
    if (!upload || flying.current.has(key)) return
    flying.current.add(key)
    editFile(conversationId, key, { state: "uploading", error: undefined })
    const result = await settle(() => upload(file, conversationId))
    flying.current.delete(key)
    // A file removed meanwhile is simply not found, and the answer is dropped.
    editFile(
      conversationId,
      key,
      result.ok
        ? { state: "done", attachment: result.attachment }
        : { state: "failed", error: result.error }
    )
  }

  function addFiles(conversationId: string, files: File[]) {
    const added = files.map((file) => ({ key: newId(), file, state: "uploading" as const }))
    edit(conversationId, (draft) => ({ ...draft, files: [...draft.files, ...added] }))
    added.forEach(({ key, file }) => void runUpload(conversationId, key, file))
  }

  async function deliver(message: OutgoingMessage) {
    const { clientId } = message
    if (flying.current.has(clientId)) return
    flying.current.add(clientId)
    const patch = (next: Partial<Pending>) =>
      setOutbox((list) =>
        list.map((e) => (e.draft.clientId === clientId ? { ...e, ...next } : e))
      )
    patch({ state: "sending", error: undefined })
    const result = await settle(() => send(message))
    flying.current.delete(clientId)
    patch(
      result.ok
        ? { state: "sent", serverId: result.message?.id }
        : { state: "failed", error: result.error }
    )
  }

  /** False when there is nothing to send or a file is not ready. */
  function submit(conversationId: string, replyTo?: string) {
    const draft = draftOf(conversationId)
    const text = draft.text.trim()
    if (draft.files.some((f) => f.state !== "done")) return false
    if (!text && !draft.files.length) return false
    const message: OutgoingMessage = {
      clientId: newId(),
      conversationId,
      text,
      replyTo,
      attachments: draft.files.flatMap((f) => f.attachment ?? []),
    }
    setDrafts((all) => ({ ...all, [conversationId]: EMPTY }))
    setOutbox((list) => [
      ...list,
      { draft: message, state: "sending", sentAt: new Date().toISOString() },
    ])
    void deliver(message)
    return true
  }

  async function destroy(conversationId: string, messageId: string) {
    const tag = `delete:${messageId}`
    if (!remove || flying.current.has(tag)) return false
    flying.current.add(tag)
    setDeleting((all) => ({ ...all, [messageId]: "busy" }))
    const result = await settle(() => remove(conversationId, messageId))
    flying.current.delete(tag)
    setDeleting((all) => {
      const next = { ...all }
      if (result.ok) delete next[messageId]
      else next[messageId] = "failed"
      return next
    })
    if (result.ok) setDeleted((set) => new Set(set).add(messageId))
    return result.ok
  }

  return {
    outbox,
    deleted,
    deleting,
    draftOf,
    setText: (id: string, text: string) => edit(id, (d) => ({ ...d, text })),
    setReply: (id: string, replyTo?: string) => edit(id, (d) => ({ ...d, replyTo })),
    addFiles,
    retryFile: (id: string, f: DraftFile) => void runUpload(id, f.key, f.file),
    removeFile: (id: string, key: string) =>
      edit(id, (d) => ({ ...d, files: d.files.filter((f) => f.key !== key) })),
    submit,
    retry: (entry: Pending) => void deliver(entry.draft),
    discard: (clientId: string) =>
      setOutbox((list) => list.filter((e) => e.draft.clientId !== clientId)),
    destroy,
  }
}

export type Messenger = ReturnType<typeof useMessenger>
