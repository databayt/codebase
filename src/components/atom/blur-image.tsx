"use client"

import * as React from "react"
import Image, { type ImageProps } from "next/image"

import { cn } from "@/lib/utils"
import { NEUTRAL_BLUR } from "@/components/atom/blur-placeholder"

export type BlurImageProps = ImageProps & {
  /** Fade only, no blur. Use for small icons, logos and avatars. */
  plain?: boolean
}

/**
 * next/image drop-in: the photo arrives blurred and sharpens as it loads.
 * The parent owns the box (`relative overflow-hidden bg-muted` plus an aspect
 * ratio), which also keeps the slight scale from spilling.
 */
export function BlurImage({
  className,
  onLoad,
  plain = false,
  placeholder,
  blurDataURL,
  alt,
  ...props
}: BlurImageProps) {
  const [loaded, setLoaded] = React.useState(false)

  // Static imports carry their own blurDataURL.
  const staticBlur = typeof props.src === "object" && "blurDataURL" in props.src
  const blur = blurDataURL ?? (staticBlur ? undefined : NEUTRAL_BLUR)

  return (
    <Image
      {...props}
      alt={alt}
      placeholder={placeholder ?? (plain ? "empty" : "blur")}
      blurDataURL={plain ? undefined : blur}
      data-loaded={loaded ? "" : undefined}
      onLoad={(event) => {
        setLoaded(true)
        onLoad?.(event)
      }}
      className={cn(
        "transition-[filter,scale,opacity] duration-700 ease-out motion-reduce:transition-none",
        loaded
          ? "scale-100 opacity-100 blur-none"
          : plain
            ? "opacity-0"
            : "scale-105 blur-xl motion-reduce:scale-100 motion-reduce:blur-none",
        className
      )}
    />
  )
}
