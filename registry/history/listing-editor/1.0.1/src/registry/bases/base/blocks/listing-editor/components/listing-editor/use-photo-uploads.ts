"use client"

import * as React from "react"

import { newKey } from "./logic"
import type { ListingPhoto, UploadResult } from "./types"

export type PendingPhoto = {
  key: string
  epoch: number
  file: File
  preview: string
  state: "uploading" | "failed"
  error?: string
}

type Options = {
  epoch: number
  upload: (file: File) => Promise<UploadResult>
  onUploaded: (photo: ListingPhoto) => void
}

export function usePhotoUploads({ epoch, upload, onUploaded }: Options) {
  const [items, setItems] = React.useState<PendingPhoto[]>([])
  // What is still wanted: an answer for anything else is dropped.
  const wanted = React.useRef(new Map<string, string>())

  function forget(key: string) {
    const preview = wanted.current.get(key)
    if (preview) URL.revokeObjectURL(preview)
    wanted.current.delete(key)
    setItems((now) => now.filter((item) => item.key !== key))
  }

  // Another listing, or the editor closing: let go of every preview.
  React.useEffect(() => {
    const open = wanted.current
    return () => {
      for (const preview of open.values()) URL.revokeObjectURL(preview)
      open.clear()
    }
  }, [epoch])

  async function send(item: PendingPhoto) {
    let result: UploadResult
    try {
      result = await upload(item.file)
    } catch {
      result = { ok: false }
    }
    if (!wanted.current.has(item.key)) return
    if (result.ok) {
      onUploaded({ id: result.id ?? item.key, url: result.url, description: "" })
      forget(item.key)
    } else {
      const error = result.error
      setItems((now) =>
        now.map((other) => (other.key === item.key ? { ...other, state: "failed", error } : other))
      )
    }
  }

  return {
    pending: items.filter((item) => item.epoch === epoch),
    add(files: File[]) {
      const added = files.map((file): PendingPhoto => {
        const item = { key: newKey(), epoch, file, preview: URL.createObjectURL(file), state: "uploading" as const }
        wanted.current.set(item.key, item.preview)
        return item
      })
      setItems((now) => [...now.filter((item) => item.epoch === epoch), ...added])
      added.forEach((item) => void send(item))
    },
    retry(item: PendingPhoto) {
      // Already on its way: a second press adds nothing.
      if (item.state !== "failed") return
      setItems((now) =>
        now.map((other) => (other.key === item.key ? { ...other, state: "uploading", error: undefined } : other))
      )
      void send({ ...item, state: "uploading" })
    },
    remove: forget,
  }
}
