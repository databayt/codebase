"use client"

import * as React from "react"

import { screenFiles, type Limits, type RejectReason } from "./files"

export type UploadResult =
  | { ok: true; url?: string; id?: string }
  | { ok: false; error?: string }

export type UploadFn = (
  file: File,
  options: { signal: AbortSignal; onProgress: (percent: number) => void }
) => Promise<UploadResult>

export type UploadedFile = { file: File; url?: string; id?: string }

export type UploadItem = {
  key: string
  file: File
  status: "queued" | "uploading" | "done" | "failed" | "cancelled"
  /** 0 to 100. */
  progress: number
  error?: string
  url?: string
  id?: string
  /** Object URL, images only. */
  preview?: string
}

export type UseFileUploadOptions = Limits & {
  upload: UploadFn
  /** Uploads running at once. */
  concurrency?: number
  /** Called when the list of finished files changes. */
  onChange?: (files: UploadedFile[]) => void
}

/** The uploader's logic without any markup: screening, a small queue, cancel and retry. */
export function useFileUpload(options: UseFileUploadOptions) {
  const [items, setItems] = React.useState<UploadItem[]>([])
  const [rejected, setRejected] = React.useState<
    { name: string; reason: RejectReason }[]
  >([])

  // The queue is driven by callbacks that outlive a render, so it reads refs.
  const list = React.useRef<UploadItem[]>([])
  const running = React.useRef(new Map<string, AbortController>())
  const latest = React.useRef(options)
  const count = React.useRef(0)

  React.useEffect(() => {
    latest.current = options
  })

  React.useEffect(() => {
    const controllers = running.current
    return () => {
      controllers.forEach((controller) => controller.abort())
      controllers.clear()
      list.current.forEach((item) => item.preview && URL.revokeObjectURL(item.preview))
    }
  }, [])

  function commit(next: UploadItem[]) {
    const done = (all: UploadItem[]) => all.filter((item) => item.status === "done")
    const before = done(list.current)
    const after = done(next)
    list.current = next
    setItems(next)
    if (before.length !== after.length || after.some((item, i) => item.key !== before[i].key)) {
      latest.current.onChange?.(after.map(({ file, url, id }) => ({ file, url, id })))
    }
  }

  function patch(key: string, change: Partial<UploadItem>) {
    commit(list.current.map((item) => (item.key === key ? { ...item, ...change } : item)))
  }

  async function start({ key, file }: UploadItem) {
    const controller = new AbortController()
    running.current.set(key, controller)
    patch(key, { status: "uploading", progress: 0, error: undefined })
    // Anything from a cancelled or replaced attempt is ignored.
    const current = () => running.current.get(key) === controller
    let result: UploadResult
    try {
      result = await latest.current.upload(file, {
        signal: controller.signal,
        onProgress: (percent) => {
          if (current() && Number.isFinite(percent)) {
            patch(key, { progress: Math.min(100, Math.max(0, percent)) })
          }
        },
      })
    } catch {
      result = { ok: false }
    }
    if (!current()) return
    running.current.delete(key)
    patch(
      key,
      result.ok
        ? { status: "done", progress: 100, url: result.url, id: result.id }
        : { status: "failed", error: result.error }
    )
    pump()
  }

  function pump() {
    const limit = Math.max(1, latest.current.concurrency ?? 2)
    while (running.current.size < limit) {
      const next = list.current.find((item) => item.status === "queued")
      if (!next) return
      void start(next)
    }
  }

  function stop(key: string) {
    running.current.get(key)?.abort()
    running.current.delete(key)
  }

  function add(files: File[]) {
    const screened = screenFiles(files, list.current.length, latest.current)
    setRejected(screened.rejected)
    if (!screened.accepted.length) return
    commit([
      ...list.current,
      ...screened.accepted.map((file): UploadItem => {
        count.current += 1
        return {
          key: `file-${count.current}`,
          file,
          status: "queued",
          progress: 0,
          preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        }
      }),
    ])
    pump()
  }

  function cancel(key: string) {
    const item = list.current.find((entry) => entry.key === key)
    if (item?.status !== "queued" && item?.status !== "uploading") return
    stop(key)
    patch(key, { status: "cancelled", progress: 0 })
    pump()
  }

  function retry(key: string) {
    const item = list.current.find((entry) => entry.key === key)
    if (item?.status !== "failed" && item?.status !== "cancelled") return
    patch(key, { status: "queued", progress: 0, error: undefined })
    pump()
  }

  function remove(key: string) {
    const item = list.current.find((entry) => entry.key === key)
    if (!item) return
    stop(key)
    if (item.preview) URL.revokeObjectURL(item.preview)
    setRejected([])
    commit(list.current.filter((entry) => entry.key !== key))
    pump()
  }

  const busy = items.some((item) => item.status === "queued" || item.status === "uploading")

  return { items, rejected, busy, add, cancel, retry, remove }
}
