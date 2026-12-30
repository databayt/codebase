"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { SectionProps } from "./fields"
import { move } from "./logic"
import type { usePhotoUploads } from "./use-photo-uploads"

type Props = Omit<SectionProps, "edit"> & {
  uploads: ReturnType<typeof usePhotoUploads>
  maxPhotos: number
  edit: (patch: Partial<SectionProps["form"]>) => void
}

export function Photos({ form, t, errors, edit, uploads, maxPhotos }: Props) {
  const input = React.useRef<HTMLInputElement>(null)
  const adder = React.useRef<HTMLButtonElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const dragged = React.useRef<string | null>(null)
  const [refused, setRefused] = React.useState("")
  // A moved or removed tile takes the focus with it: put it back after the render.
  const want = React.useRef<{ id: string; control: string } | "add" | null>(null)
  const { photos } = form

  React.useEffect(() => {
    const target = want.current
    if (!target) return
    want.current = null
    if (target === "add") return adder.current?.focus()
    const tile = [...(list.current?.querySelectorAll<HTMLElement>("[data-photo]") ?? [])].find(
      (el) => el.dataset.photo === target.id
    )
    const control = tile?.querySelector<HTMLElement>(`[data-control="${target.control}"]`)
    ;(control ?? tile)?.focus()
  })

  function reorder(id: string, to: number, control: string) {
    const from = photos.findIndex((p) => p.id === id)
    const next = move(photos, from, to)
    if (next === photos) return
    want.current = { id, control }
    edit({ photos: next })
  }

  function pick(files: FileList | null) {
    const images = [...(files ?? [])].filter((file) => file.type.startsWith("image/"))
    const room = Math.max(0, maxPhotos - photos.length - uploads.pending.length)
    setRefused(
      images.length < (files?.length ?? 0)
        ? t.notImage
        : images.length > room
          ? t.tooMany.replace("{n}", String(maxPhotos))
          : ""
    )
    if (images.length && room) uploads.add(images.slice(0, room))
  }

  return (
    <>
      <div className="text-sm text-muted-foreground">{t.photoHint}</div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          pick(e.target.files)
          e.target.value = ""
        }}
      />
      <Button
        ref={adder}
        type="button"
        variant="outline"
        data-field="photos"
        className="h-20 w-full border-dashed"
        onClick={() => input.current?.click()}
      >
        <ImagePlus aria-hidden />
        {t.addPhotos}
      </Button>
      {(refused || errors.photos) && (
        <div role="alert" className="text-sm text-destructive">
          {refused || errors.photos}
        </div>
      )}

      <div ref={list} className="grid gap-3 sm:grid-cols-2">
        {photos.map((photo, i) => {
          const name = t.photoName.replace("{n}", String(i + 1))
          return (
            <div
              key={photo.id}
              data-photo={photo.id}
              role="group"
              aria-label={name}
              tabIndex={-1}
              onDragOver={(e) => dragged.current && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (dragged.current) reorder(dragged.current, i, "")
                dragged.current = null
              }}
              className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <div className="relative">
                <img
                  src={photo.url}
                  alt={photo.description || name}
                  draggable
                  onDragStart={() => (dragged.current = photo.id)}
                  onDragEnd={() => (dragged.current = null)}
                  className="aspect-4/3 w-full cursor-grab rounded-lg bg-muted object-cover"
                />
                {i === 0 && (
                  <span className="absolute start-2 top-2 rounded-full bg-background px-2 py-0.5 text-xs font-medium">
                    {t.cover}
                  </span>
                )}
              </div>
              <label className="flex flex-col gap-1 text-xs">
                {t.photoText}
                <Input
                  value={photo.description}
                  maxLength={160}
                  className="h-10"
                  onChange={(e) =>
                    edit({
                      photos: photos.map((p) =>
                        p.id === photo.id ? { ...p, description: e.target.value } : p
                      ),
                    })
                  }
                />
              </label>
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ["earlier", ArrowLeft, i - 1],
                    ["later", ArrowRight, i + 1],
                  ] as const
                ).map(([control, Icon, to]) => (
                  <Button
                    key={control}
                    type="button"
                    variant="ghost"
                    data-control={control}
                    className="size-11 aria-disabled:opacity-40"
                    aria-label={`${t[control]}: ${name}`}
                    aria-disabled={to < 0 || to >= photos.length}
                    onClick={() => reorder(photo.id, to, control)}
                  >
                    <Icon className="rtl:rotate-180" aria-hidden />
                  </Button>
                ))}
                {i > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    data-control="cover"
                    className="h-11"
                    onClick={() => reorder(photo.id, 0, "cover")}
                  >
                    {t.makeCover}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  className="ms-auto size-11 text-destructive"
                  aria-label={`${t.remove}: ${name}`}
                  onClick={() => {
                    const near = photos[i + 1] ?? photos[i - 1]
                    want.current = near ? { id: near.id, control: "" } : "add"
                    edit({ photos: photos.filter((p) => p.id !== photo.id) })
                  }}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
            </div>
          )
        })}
        {uploads.pending.map((item) => (
          <div key={item.key} data-pending className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-2">
            <img src={item.preview} alt="" className="aspect-4/3 w-full rounded-lg bg-muted object-cover opacity-60" />
            <div className="truncate text-xs text-muted-foreground" dir="auto">
              {item.file.name}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              {item.state === "uploading" ? (
                <span role="status" className="flex items-center gap-2">
                  <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                  {t.uploading}
                </span>
              ) : (
                <span role="alert" className="text-destructive">
                  {item.error || t.uploadFailed}
                </span>
              )}
              <span className="ms-auto flex gap-1">
                {/* Stays while the retry runs, so that the focus is not lost. */}
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 aria-disabled:opacity-40"
                  aria-disabled={item.state === "uploading"}
                  onClick={() => uploads.retry(item)}
                >
                  {t.retry}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="size-11 text-destructive"
                  aria-label={`${t.remove}: ${item.file.name}`}
                  onClick={() => {
                    want.current = "add"
                    uploads.remove(item.key)
                  }}
                >
                  <Trash2 aria-hidden />
                </Button>
              </span>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
