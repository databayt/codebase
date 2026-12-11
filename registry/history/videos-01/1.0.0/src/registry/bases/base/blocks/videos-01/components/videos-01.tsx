import { cn } from "@/lib/utils"
import {
  VideoCard,
  VideoRow,
  type VideoItem,
} from "@/registry/bases/base/blocks/videos-01/components/videos-01-card"

export type VideosDictionary = {
  eyebrow?: string
  title: string
  description: string
  playLabel: string
  featured: VideoItem[]
  more: { title: string; items: VideoItem[] }
}

/**
 * Video section: a grid of featured videos and a compact list of more
 * videos beneath it. Links only; playback lives on the destination page.
 */
export function Videos({
  dictionary,
  lang,
  className,
}: {
  dictionary: VideosDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"

  return (
    <section
      dir={dir}
      className={cn("mx-auto w-full max-w-6xl px-4 py-12 md:py-20", className)}
    >
      <header className="mb-8 flex flex-col items-center gap-2 text-center">
        {dictionary.eyebrow && (
          <p className="text-sm font-medium text-muted-foreground">
            {dictionary.eyebrow}
          </p>
        )}
        <h2 className="font-heading text-3xl font-bold text-balance md:text-5xl">
          {dictionary.title}
        </h2>
        <p className="max-w-prose text-base text-muted-foreground md:text-lg">
          {dictionary.description}
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {dictionary.featured.map((video) => (
          <li key={video.href}>
            <VideoCard video={video} playLabel={dictionary.playLabel} />
          </li>
        ))}
      </ul>

      <div className="mt-14 flex flex-col gap-4">
        <h3 className="text-xl font-semibold">{dictionary.more.title}</h3>
        <ul className="grid gap-2 md:grid-cols-2">
          {dictionary.more.items.map((video) => (
            <li key={video.href}>
              <VideoRow video={video} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
