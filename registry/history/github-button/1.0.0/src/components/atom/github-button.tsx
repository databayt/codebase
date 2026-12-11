import * as React from "react"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { GitHub } from "@/components/atom/icons"

export interface GithubButtonProps extends Omit<React.ComponentProps<"a">, "href"> {
  /** Repository or profile URL. */
  url: string
  /** Accessible name; also shown as text when `showLabel` is set. */
  label?: string
  showLabel?: boolean
}

/** Icon link to a GitHub repository or profile. */
export function GithubButton({
  url,
  label = "GitHub",
  showLabel = false,
  className,
  ...props
}: GithubButtonProps) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={showLabel ? undefined : label}
      className={cn(buttonVariants({ variant: "outline", size: showLabel ? "default" : "icon" }), className)}
      {...props}
    >
      <GitHub className="size-4" />
      {showLabel && label}
    </a>
  )
}
