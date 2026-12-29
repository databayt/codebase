"use client"

import { GripIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { MediaFrame } from "@/components/atom/media-frame"

/** One large photo and four small ones; "show all" lists every photo. */
export function ListingPhotos({
  photos,
  dir,
  labels,
}: {
  photos: { src?: string; alt: string }[]
  dir: "ltr" | "rtl"
  labels: { showAll: string; all: string; close: string }
}) {
  return (
    <Dialog>
      <div className="relative">
        <div className="grid gap-2 overflow-hidden rounded-2xl md:h-112 md:grid-cols-4 md:grid-rows-2">
          {photos.slice(0, 5).map((photo, i) => (
            <div key={i} className={cn("min-h-0", i === 0 ? "md:col-span-2 md:row-span-2" : "hidden md:block")}>
              <MediaFrame
                src={photo.src}
                alt={photo.alt}
                sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "25vw"}
                loading={i === 0 ? "eager" : "lazy"}
                className="rounded-none md:aspect-auto md:h-full"
              />
            </div>
          ))}
        </div>
        <DialogTrigger
          render={<Button variant="outline" className="absolute end-3 bottom-3 bg-background dark:bg-background" />}
        >
          <GripIcon />
          {labels.showAll}
        </DialogTrigger>
      </div>

      <DialogContent
        dir={dir}
        showCloseButton={false}
        className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl motion-reduce:animate-none"
      >
        <div className="flex items-center justify-between gap-4">
          <DialogTitle className="text-lg font-semibold">{labels.all}</DialogTitle>
          <DialogClose render={<Button variant="ghost" size="icon-lg" aria-label={labels.close} />}>
            <XIcon />
          </DialogClose>
        </div>
        {photos.map((photo, i) => (
          <MediaFrame key={i} src={photo.src} alt={photo.alt} sizes="640px" />
        ))}
      </DialogContent>
    </Dialog>
  )
}
