"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { ArticleStrings } from "./dictionary"
import { newKey, safeImage } from "./text"
import type { UploadResult } from "./types"

export type Upload = { token: string; file: File; preview: string; busy: boolean; error?: string }

/** One upload per place (the cover, or an image block). Only the latest answer counts. */
export function useUploads(onUpload: (file: File) => Promise<UploadResult>, done: (place: string, url: string) => void, epoch: number) {
  const [uploads, setUploads] = React.useState<Record<string, Upload>>({})
  // Another article has places of the same name: nothing carries over.
  const [at, setAt] = React.useState(epoch)
  if (at !== epoch) {
    setAt(epoch)
    setUploads({})
  }
  const wanted = React.useRef(new Map<string, { token: string; preview: string }>())
  const latest = React.useRef(done)
  React.useLayoutEffect(() => {
    latest.current = done
  })

  const drop = (place: string) => {
    const preview = wanted.current.get(place)?.preview
    if (preview) URL.revokeObjectURL(preview)
    wanted.current.delete(place)
    setUploads((all) => {
      const next = { ...all }
      delete next[place]
      return next
    })
  }

  React.useEffect(() => {
    const open = wanted.current
    return () => {
      for (const { preview } of open.values()) if (preview) URL.revokeObjectURL(preview)
      open.clear()
    }
  }, [epoch])

  async function send(place: string, upload: Upload) {
    let result: UploadResult
    try {
      result = await onUpload(upload.file)
    } catch {
      result = { ok: false }
    }
    if (wanted.current.get(place)?.token !== upload.token) return
    if (result.ok) {
      latest.current(place, result.url)
      drop(place)
    } else {
      const error = result.error ?? ""
      setUploads((all) => ({ ...all, [place]: { ...upload, busy: false, error } }))
    }
  }

  function start(place: string, file: File, refused: string) {
    const old = wanted.current.get(place)?.preview
    if (old) URL.revokeObjectURL(old)
    const image = file.type.startsWith("image/")
    const upload: Upload = {
      token: newKey(),
      file,
      preview: image ? URL.createObjectURL(file) : "",
      busy: image,
      error: image ? undefined : refused,
    }
    wanted.current.set(place, upload)
    setUploads((all) => ({ ...all, [place]: upload }))
    if (image) void send(place, upload)
  }

  return {
    uploads,
    busy: Object.values(uploads).some((u) => u.busy),
    start,
    drop,
    retry(place: string) {
      const upload = uploads[place]
      if (!upload || upload.busy || !upload.preview) return
      const again = { ...upload, busy: true, error: undefined }
      setUploads((all) => ({ ...all, [place]: again }))
      void send(place, again)
    },
  }
}

type Props = {
  place: string
  label: string
  url: string
  alt: string
  store: ReturnType<typeof useUploads>
  t: ArticleStrings
  onAlt: (alt: string) => void
  onRemove: () => void
}

export function ImageField({ place, label, url, alt, store, t, onAlt, onRemove }: Props) {
  const input = React.useRef<HTMLInputElement>(null)
  const upload = store.uploads[place]
  const shown = upload?.preview || safeImage(url)
  const failed = upload && !upload.busy

  return (
    <div className="flex flex-col gap-2" data-image={place}>
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt={alt} className="max-h-64 w-full rounded-lg bg-muted object-contain" />
      ) : null}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) store.start(place, file, t.notImage)
        }}
      />
      {failed ? (
        <div role="alert" className="text-sm font-medium text-destructive">
          {upload.preview ? `${t.uploadFailed} ${upload.error ?? ""}` : upload.error}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {upload?.preview ? (
          // One button for both states, so the focus stays on it while it works.
          <Button type="button" variant="outline" className="h-10" data-part="retry-upload" aria-disabled={upload.busy} onClick={() => store.retry(place)}>
            {upload.busy ? t.uploading : t.retryUpload}
          </Button>
        ) : null}
        <Button type="button" variant="outline" className="h-10" data-part="choose" onClick={() => input.current?.click()}>
          {shown ? t.replace : t.choose}
        </Button>
        {url || upload ? (
          <Button
            type="button"
            variant="ghost"
            className="h-10"
            onClick={() => {
              store.drop(place)
              onRemove()
              input.current?.parentElement?.querySelector<HTMLElement>("[data-part=choose]")?.focus()
            }}
          >
            {t.removeImage}
          </Button>
        ) : null}
      </div>
      {url ? <Input value={alt} maxLength={200} aria-label={t.alt} placeholder={t.alt} onChange={(e) => onAlt(e.target.value)} /> : null}
    </div>
  )
}
