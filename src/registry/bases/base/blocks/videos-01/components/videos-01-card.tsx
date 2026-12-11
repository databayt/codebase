import { Play } from "lucide-react"

export type VideoItem = {
  title: string
  description?: string
  href: string
  image: string
  author: string
  date: string
  duration?: string
}

/** Large card for the featured grid. */
export function VideoCard({
  video,
  playLabel,
}: {
  video: VideoItem
  playLabel: string
}) {
  return (
    <a
      href={video.href}
      className="group flex h-full flex-col gap-4 rounded-2xl p-3 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={video.image}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="flex size-12 items-center justify-center rounded-full bg-background text-foreground shadow">
            <Play aria-hidden="true" className="size-5 rtl:-scale-x-100" />
          </span>
        </span>
        {video.duration && (
          <span className="absolute end-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white tabular-nums">
            {video.duration}
          </span>
        )}
        <span className="sr-only">{playLabel}</span>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold text-balance">{video.title}</h3>
        {video.description && (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {video.description}
          </p>
        )}
        <p className="mt-auto text-xs text-muted-foreground">
          {video.author}
          <span aria-hidden="true"> · </span>
          {video.date}
        </p>
      </div>
    </a>
  )
}

/** Compact row for the "more videos" list. */
export function VideoRow({ video }: { video: VideoItem }) {
  return (
    <a
      href={video.href}
      className="group flex items-center gap-4 rounded-xl p-2 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:gap-6"
    >
      <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-muted md:w-44">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={video.image}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <strong className="line-clamp-2 font-semibold md:text-lg">
          {video.title}
        </strong>
        <p className="text-xs text-muted-foreground md:text-sm">
          {video.author}
          <span aria-hidden="true"> · </span>
          {video.date}
        </p>
      </div>
    </a>
  )
}
