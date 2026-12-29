"use client"

import * as React from "react"
import { GripIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { MediaFrame } from "@/components/atom/media-frame"
import {
  GalleryActions,
  GalleryTour,
} from "@/registry/bases/base/blocks/gallery-01/components/gallery-01-tour"

export type GalleryDictionary = {
  title: string
  location: string
  showAll: string
  /** `{number}` is replaced. */
  openPhoto: string
  tourTitle: string
  back: string
  share: string
  save: string
  saved: string
  /** `{count}` is replaced; the key is picked by the locale's plural rules. */
  photoCount: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
  rooms: { id: string; name: string; photos: { id: string; src?: string; alt: string }[] }[]
}

/** One large photo and four small ones; any of them opens the photo tour. */
export function Gallery({
  dictionary,
  lang,
  className,
  onShare,
  onSaveChange,
}: {
  dictionary: GalleryDictionary
  lang: "en" | "ar"
  className?: string
  onShare?: () => void
  onSaveChange?: (saved: boolean) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [startAt, setStartAt] = React.useState<string | null>(null)
  const [saved, setSaved] = React.useState(false)

  // The first photo of every room leads, so the grid shows the whole place.
  const photos = [
    ...dictionary.rooms.map((room) => room.photos[0]),
    ...dictionary.rooms.flatMap((room) => room.photos.slice(1)),
  ].filter((photo) => photo !== undefined)

  const show = (id: string | null) => {
    setStartAt(id)
    setOpen(true)
  }

  const actions = (
    <GalleryActions
      dictionary={dictionary}
      saved={saved}
      onShare={onShare}
      onSave={() => {
        setSaved(!saved)
        onSaveChange?.(!saved)
      }}
    />
  )

  return (
    <section dir={lang === "ar" ? "rtl" : "ltr"} className={cn("mx-auto w-full max-w-6xl px-4 py-8 md:py-12", className)}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{dictionary.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{dictionary.location}</p>
        </div>
        {actions}
      </div>

      <div className="relative">
        <div className="grid gap-2 overflow-hidden rounded-2xl md:h-112 md:grid-cols-4 md:grid-rows-2">
          {photos.slice(0, 5).map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              aria-label={dictionary.openPhoto.replace("{number}", String(i + 1))}
              onClick={() => show(photo.id)}
              className={cn(
                "relative min-h-0 outline-none transition-[filter] hover:brightness-90 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
                i === 0 ? "md:col-span-2 md:row-span-2" : "hidden md:block"
              )}
            >
              <MediaFrame
                src={photo.src}
                sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "25vw"}
                loading={i === 0 ? "eager" : "lazy"}
                className="rounded-none md:aspect-auto md:h-full"
              />
            </button>
          ))}
        </div>
        <Button type="button" variant="outline" onClick={() => show(null)} className="absolute end-3 bottom-3 bg-background dark:bg-background">
          <GripIcon />
          {dictionary.showAll}
        </Button>
      </div>

      <GalleryTour
        dictionary={dictionary}
        lang={lang}
        open={open}
        onOpenChange={setOpen}
        startAt={startAt}
        actions={actions}
      />
    </section>
  )
}
