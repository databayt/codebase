"use client"

import * as React from "react"

import type { MailFolder, MailMessage, MailSummary, OutgoingMail } from "./mail"

type Failed = { ok: false; error?: string }

export type UseMailInboxOptions = {
  loadFolders: () => Promise<{ ok: true; folders: MailFolder[] } | Failed>
  /** One page, newest first. No `nextCursor` means it was the last one. */
  loadMessages: (request: {
    folderId: string
    query: string
    cursor?: string
  }) => Promise<{ ok: true; messages: MailSummary[]; nextCursor?: string } | Failed>
  loadMessage: (id: string, folderId: string) => Promise<{ ok: true; message: MailMessage } | Failed>
  /** Leave out to remove compose, reply and forward. */
  sendMail?: (mail: OutgoingMail) => Promise<{ ok: true } | Failed>
  /** Called when an unread message is opened. */
  markRead?: (id: string) => Promise<{ ok: true } | Failed>
  defaultFolderId?: string
}

/** A thrown call counts as a failed one. */
async function settle<T extends { ok: boolean }>(call: () => Promise<T>): Promise<T | Failed> {
  try {
    return await call()
  } catch {
    return { ok: false }
  }
}

type Page = {
  key: string
  messages: MailSummary[]
  next?: string
  error?: string | true
  more?: "loading" | string | true
}

/** Folders, pages and the open message, with answers for places already left dropped. */
export function useMailInbox(options: UseMailInboxOptions) {
  const calls = React.useRef(options)
  React.useEffect(() => {
    calls.current = options
  })

  const [folders, setFolders] = React.useState<MailFolder[] | null>(null)
  const [foldersError, setFoldersError] = React.useState<string | true | null>(null)
  const [foldersVersion, setFoldersVersion] = React.useState(0)
  const [chosen, setFolder] = React.useState(options.defaultFolderId)
  const folderId = chosen ?? folders?.[0]?.id

  React.useEffect(() => {
    let wanted = true
    void settle(() => calls.current.loadFolders()).then((result) => {
      if (!wanted) return
      if (result.ok) setFolders(result.folders)
      setFoldersError(result.ok ? null : (result.error ?? true))
    })
    return () => {
      wanted = false
    }
  }, [foldersVersion])

  const [query, setQuery] = React.useState("")
  const [version, setVersion] = React.useState(0)
  const [page, setPage] = React.useState<Page | null>(null)
  // One string names what the list is showing; anything for another one is stale.
  const key = JSON.stringify([folderId, query, version])

  React.useEffect(() => {
    if (folderId === undefined) return
    let wanted = true
    void settle(() => calls.current.loadMessages({ folderId, query })).then((result) => {
      if (!wanted) return
      setPage(
        result.ok
          ? { key, messages: result.messages, next: result.nextCursor }
          : { key, messages: [], error: result.error ?? true }
      )
    })
    return () => {
      wanted = false
    }
  }, [key, folderId, query])

  const current = page?.key === key ? page : null
  const paging = React.useRef("")

  async function loadMore() {
    const cursor = current?.next
    if (!cursor || folderId === undefined || paging.current === `${key}${cursor}`) return
    const token = `${key}${cursor}`
    paging.current = token
    const update = (change: (old: Page) => Page) =>
      setPage((old) => (old?.key === key ? change(old) : old))
    update((old) => ({ ...old, more: "loading" }))
    const result = await settle(() => calls.current.loadMessages({ folderId, query, cursor }))
    if (paging.current === token) paging.current = ""
    update((old) => {
      if (!result.ok) return { ...old, more: result.error ?? true }
      const have = new Set(old.messages.map((m) => m.id))
      return {
        key,
        messages: [...old.messages, ...result.messages.filter((m) => !have.has(m.id))],
        next: result.nextCursor,
      }
    })
  }

  const [openId, setOpenId] = React.useState<string | null>(null)
  const [attempt, setAttempt] = React.useState(0)
  const [answer, setAnswer] = React.useState<{
    id: string
    attempt: number
    message?: MailMessage
    error?: string | true
  } | null>(null)
  const [read, setRead] = React.useState<ReadonlySet<string>>(new Set())
  const openFolder = React.useRef("")

  React.useEffect(() => {
    if (openId === null) return
    let wanted = true
    void settle(() => calls.current.loadMessage(openId, openFolder.current)).then((result) => {
      if (!wanted) return
      if (!result.ok) return setAnswer({ id: openId, attempt, error: result.error ?? true })
      setAnswer({ id: openId, attempt, message: result.message })
      if (!result.message.unread) return
      setRead((old) => new Set(old).add(openId))
      const mark = calls.current.markRead
      if (!mark) return
      void settle(() => mark(openId)).then((marked) => {
        if (marked.ok) return setFoldersVersion((v) => v + 1)
        setRead((old) => new Set([...old].filter((id) => id !== openId)))
      })
    })
    return () => {
      wanted = false
    }
  }, [openId, attempt])

  const opened = answer && answer.id === openId && answer.attempt === attempt ? answer : null

  return {
    folders,
    foldersError,
    folderId,
    selectFolder(id: string) {
      setFolder(id)
      setOpenId(null)
    },
    query,
    setQuery,
    messages: (current?.messages ?? []).map((m) => (read.has(m.id) ? { ...m, unread: false } : m)),
    listLoading: !current && !(folderId === undefined && (folders || foldersError)),
    listError: current?.error,
    more: current?.next !== undefined ? (current.more ?? "idle") : null,
    loadMore,
    openId,
    open(id: string | null) {
      openFolder.current = folderId ?? ""
      setOpenId(id)
      setAttempt((n) => n + 1)
    },
    message: opened?.message,
    messageError: opened?.error,
    reload() {
      setVersion((v) => v + 1)
      setFoldersVersion((v) => v + 1)
    },
  }
}
