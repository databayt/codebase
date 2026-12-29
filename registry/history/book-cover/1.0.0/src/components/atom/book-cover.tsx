"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { BlurImage } from "@/components/atom/blur-image"
import { blurFromColor } from "@/components/atom/blur-placeholder"

export interface BookCoverProps {
  title: string
  author?: string
  src?: string | null
  /** Hex colour of the drawn cover, and of the placeholder while a photo loads. */
  color?: string | null
  sizes?: string
  className?: string
}

/** Book cover from an image; draws a titled cover when there is none or it fails. */
export function BookCover({
  title,
  author,
  src,
  color,
  sizes = "(min-width: 768px) 200px, 40vw",
  className,
}: BookCoverProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)

  return (
    <div
      className={cn(
        "@container relative aspect-[2/3] w-full overflow-hidden rounded-sm rounded-e-md bg-primary text-primary-foreground shadow-md",
        className
      )}
      style={color ? { backgroundColor: color, color: "white" } : undefined}
    >
      {src && src !== failedSrc ? (
        <BlurImage
          src={src}
          alt={title}
          fill
          sizes={sizes}
          blurDataURL={blurFromColor(color)}
          onError={() => setFailedSrc(src)}
          className="object-cover"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1 p-4 text-center">
          <p className="line-clamp-4 text-[clamp(0.75rem,10cqi,1.5rem)] leading-snug font-bold text-balance">{title}</p>
          {author && <p className="line-clamp-2 text-[clamp(0.625rem,7cqi,1rem)] opacity-75">{author}</p>}
        </div>
      )}
      {/* Hinge line on the spine side. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 start-0 w-[6%] border-e border-black/15 bg-linear-to-r from-black/20 to-transparent rtl:bg-linear-to-l"
      />
    </div>
  )
}
