import { PlayIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { MediaFrame } from "@/components/atom/media-frame"

export type Articles02Item = {
  title: string
  description?: string
  href: string
  image?: string
  author: string
  avatar?: string
  date: string
  section?: string
  video?: boolean
}

const link =
  "group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
const heading =
  "font-semibold text-balance group-hover:underline group-hover:underline-offset-4"

function Byline({ item }: { item: Articles02Item }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <Avatar size="sm">
        {item.avatar && <AvatarImage src={item.avatar} alt="" />}
        <AvatarFallback aria-hidden="true">
          {item.author.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <span className="font-medium text-foreground">{item.author}</span>
      {item.section && (
        <>
          <span aria-hidden="true">·</span>
          <span>{item.section}</span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span>{item.date}</span>
    </span>
  )
}

/** The section's first story: a large square thumbnail beside an oversized title. */
export function Articles02Feature({ item }: { item: Articles02Item }) {
  return (
    <a
      href={item.href}
      className={cn(link, "flex flex-col gap-5 md:flex-row md:items-center")}
    >
      <MediaFrame
        src={item.image}
        ratio="1/1"
        className="shrink-0 md:w-52 lg:w-64"
      />
      <span className="flex min-w-0 flex-col gap-3">
        <h3 className={cn(heading, "text-2xl leading-snug md:text-4xl")}>
          {item.title}
        </h3>
        {item.description && (
          <span className="text-base text-muted-foreground md:text-lg">
            {item.description}
          </span>
        )}
        <Byline item={item} />
      </span>
    </a>
  )
}

/** Square thumbnail on the start side, title, excerpt and byline. */
export function Articles02Row({ item }: { item: Articles02Item }) {
  return (
    <a href={item.href} className={cn(link, "flex items-start gap-4")}>
      <MediaFrame
        src={item.image}
        ratio="1/1"
        sizes="120px"
        className="w-20 shrink-0 md:w-30"
      />
      <span className="flex min-w-0 flex-col gap-2">
        <h3 className={cn(heading, "text-base md:text-xl")}>{item.title}</h3>
        {item.description && (
          <span className="line-clamp-2 text-sm text-muted-foreground">
            {item.description}
          </span>
        )}
        <Byline item={item} />
      </span>
    </a>
  )
}

export function Articles02Media({
  item,
  videoLabel,
}: {
  item: Articles02Item
  videoLabel: string
}) {
  return (
    <a href={item.href} className={cn(link, "flex flex-col gap-3")}>
      <span className="relative block">
        <MediaFrame src={item.image} ratio="16/9" />
        {item.video && (
          <span className="absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/60 text-white">
            <PlayIcon aria-hidden="true" className="size-4 fill-current" />
            <span className="sr-only">{videoLabel}</span>
          </span>
        )}
      </span>
      <h3 className={cn(heading, "line-clamp-2 text-lg")}>{item.title}</h3>
      <span className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{item.author}</span>
        <span aria-hidden="true"> · </span>
        {item.date}
      </span>
    </a>
  )
}
