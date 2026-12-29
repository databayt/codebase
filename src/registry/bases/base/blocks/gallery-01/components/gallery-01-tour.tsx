"use client"

import * as React from "react"
import { ChevronLeftIcon, HeartIcon, ShareIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { MediaFrame } from "@/components/atom/media-frame"
import type { GalleryDictionary } from "@/registry/bases/base/blocks/gallery-01/components/gallery-01"

export function GalleryActions({
  dictionary,
  saved,
  onSave,
  onShare,
}: {
  dictionary: GalleryDictionary
  saved: boolean
  onSave: () => void
  onShare?: () => void
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button type="button" variant="ghost" size="lg" onClick={onShare} aria-label={dictionary.share}>
        <ShareIcon />
        <span className="hidden sm:inline">{dictionary.share}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="lg"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={dictionary.save}
      >
        <HeartIcon className={cn(saved && "fill-destructive text-destructive")} />
        <span className="hidden sm:inline">{saved ? dictionary.saved : dictionary.save}</span>
      </Button>
    </div>
  )
}

/** Full-screen photo tour: room thumbnails that jump to the photos grouped under them. */
export function GalleryTour({
  dictionary,
  lang,
  open,
  onOpenChange,
  startAt,
  actions,
}: {
  dictionary: GalleryDictionary
  lang: "en" | "ar"
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Photo id to bring into view once the dialog has opened. */
  startAt: string | null
  actions: React.ReactNode
}) {
  const uid = React.useId()
  const rules = new Intl.PluralRules(lang)

  const scrollTo = (id: string, block: ScrollLogicalPosition, smooth = false) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document
      .getElementById(`${uid}-${id}`)
      ?.scrollIntoView({ block, behavior: smooth && !reduced ? "smooth" : "auto" })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (isOpen && startAt) scrollTo(startAt, "center")
      }}
    >
      <DialogContent
        dir={lang === "ar" ? "rtl" : "ltr"}
        showCloseButton={false}
        className="start-0 top-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-background p-0 ring-0 sm:max-w-none rtl:translate-x-0 motion-reduce:animate-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-background p-3 md:px-6">
          <Button type="button" variant="ghost" size="icon-lg" aria-label={dictionary.back} onClick={() => onOpenChange(false)}>
            <ChevronLeftIcon className="rtl:rotate-180" />
          </Button>
          {actions}
        </div>

        <div className="mx-auto w-full max-w-5xl px-4 pb-16 md:px-6">
          <DialogTitle className="text-2xl font-semibold">{dictionary.tourTitle}</DialogTitle>

          <ul className="mt-6 flex gap-3 overflow-x-auto p-1 pb-3 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible lg:grid-cols-7">
            {dictionary.rooms.map((room) => (
              <li key={room.id} className="w-40 shrink-0 md:w-auto">
                <button
                  type="button"
                  onClick={() => scrollTo(room.id, "start", true)}
                  className="group block w-full rounded-xl text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <MediaFrame src={room.photos[0]?.src} sizes="165px" className="aspect-square md:aspect-[3/2] transition-opacity group-hover:opacity-80" />
                  <span className="mt-2 block text-sm">{room.name}</span>
                </button>
              </li>
            ))}
          </ul>

          {dictionary.rooms.map((room) => {
            const n = room.photos.length
            const form = dictionary.photoCount[rules.select(n)] ?? dictionary.photoCount.other
            return (
              <section
                key={room.id}
                id={`${uid}-${room.id}`}
                aria-label={room.name}
                className="mt-10 grid scroll-mt-20 gap-4 md:grid-cols-[1fr_2fr] md:gap-8"
              >
                <div className="h-fit md:sticky md:top-20">
                  <h3 className="text-xl font-semibold">{room.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{form.replace("{count}", String(n))}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {room.photos.map((photo, i) => (
                    <div
                      key={photo.id}
                      id={`${uid}-${photo.id}`}
                      // One wide, then a pair; a photo left without a partner is wide too.
                      className={cn((i % 3 === 0 || (i % 3 === 1 && i === n - 1)) && "col-span-2")}
                    >
                      <MediaFrame src={photo.src} alt={photo.alt} sizes="(min-width: 768px) 640px, 100vw" />
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
