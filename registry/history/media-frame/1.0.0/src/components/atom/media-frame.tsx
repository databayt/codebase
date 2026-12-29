"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { BlurImage, type BlurImageProps } from "@/components/atom/blur-image"

const ratios = {
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "3/2": "aspect-[3/2]",
  "1/1": "aspect-square",
  "4/5": "aspect-[4/5]",
  "21/9": "aspect-[21/9]",
}

export interface MediaFrameProps extends Omit<BlurImageProps, "src" | "alt" | "fill" | "width" | "height"> {
  src?: BlurImageProps["src"] | null
  alt?: string
  ratio?: keyof typeof ratios
  /** Caption inside the placeholder, e.g. "Photo coming soon". */
  label?: string
  /** Classes for the image itself; `className` goes to the frame. */
  imageClassName?: string
}

/** Fixed-ratio image slot; shows a patterned placeholder until there is a photo. */
export function MediaFrame({
  src,
  alt = "",
  ratio = "4/3",
  label,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  imageClassName,
  className,
  ...props
}: MediaFrameProps) {
  const pattern = React.useId()

  return (
    <div className={cn("relative w-full overflow-hidden rounded-xl bg-muted", ratios[ratio], className)}>
      {src ? (
        <BlurImage src={src} alt={alt} fill sizes={sizes} className={cn("object-cover", imageClassName)} {...props} />
      ) : (
        <div className="absolute inset-0 flex items-end p-4 text-muted-foreground">
          <svg aria-hidden="true" className="absolute inset-0 size-full opacity-15">
            <defs>
              <pattern id={pattern} width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M14 0 28 14 14 28 0 14Z" fill="none" stroke="currentColor" strokeWidth="1.25" />
                <circle cx="14" cy="14" r="2" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${pattern})`} />
          </svg>
          {label && <span className="relative text-xs font-medium">{label}</span>}
        </div>
      )}
    </div>
  )
}
