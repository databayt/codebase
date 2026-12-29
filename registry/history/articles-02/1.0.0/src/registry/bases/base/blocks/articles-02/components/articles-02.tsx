import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { MediaFrame } from "@/components/atom/media-frame"
import {
  Articles02Feature,
  Articles02Media,
  Articles02Row,
  type Articles02Item,
} from "@/registry/bases/base/blocks/articles-02/components/articles-02-cards"
import { Articles02List } from "@/registry/bases/base/blocks/articles-02/components/articles-02-list"

type Link = { label: string; href: string }
type SectionCopy = { title: string; description: string; more: Link }

export type Articles02Dictionary = {
  banner: {
    titleStrong: string
    titleLight: string
    description: string
    primary: Link
    secondary: Link
  }
  stories: SectionCopy & { feature: Articles02Item; items: Articles02Item[] }
  media: SectionCopy & { videoLabel: string; items: Articles02Item[] }
  latest: SectionCopy & { loadMore: string; items: Articles02Item[] }
}

function Section({
  id,
  copy,
  children,
}: {
  id: string
  copy: SectionCopy
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="border-t py-10">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id={id} className="font-heading text-2xl font-semibold">
            {copy.title}
          </h2>
          <p className="text-sm text-muted-foreground">{copy.description}</p>
        </div>
        <a
          href={copy.more.href}
          className="shrink-0 rounded-sm py-2 text-primary underline underline-offset-4 outline-none hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {copy.more.label}
          <span className="sr-only">: {copy.title}</span>
        </a>
      </div>
      {children}
    </section>
  )
}

/** Editorial front page: lead banner, ruled sections and a paged list. */
export function Articles02({
  dictionary,
  lang,
  className,
}: {
  dictionary: Articles02Dictionary
  lang: "en" | "ar"
  className?: string
}) {
  const { banner, stories, media, latest } = dictionary

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("mx-auto w-full max-w-6xl px-4 py-6 md:py-10", className)}
    >
      <div className="mb-10 flex flex-col gap-6 rounded-3xl bg-primary px-6 py-10 text-primary-foreground md:flex-row md:items-center md:justify-between md:px-14 md:py-14">
        <div className="flex min-w-0 flex-col items-start gap-4">
          <h1 className="font-heading text-3xl leading-snug text-balance md:text-5xl md:leading-snug">
            <span className="font-bold">{banner.titleStrong}</span>{" "}
            <span className="font-light">{banner.titleLight}</span>
          </h1>
          <p className="max-w-2xl text-lg opacity-80 md:text-xl">
            {banner.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              className="h-11 rounded-full px-6"
              nativeButton={false}
              render={<a href={banner.primary.href} />}
            >
              {banner.primary.label}
            </Button>
            <Button
              variant="ghost"
              className="h-11 rounded-full border border-primary-foreground/40 px-6 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:hover:bg-primary-foreground/10"
              nativeButton={false}
              render={<a href={banner.secondary.href} />}
            >
              {banner.secondary.label}
            </Button>
          </div>
        </div>
        <MediaFrame ratio="1/1" className="order-first w-24 shrink-0 md:order-last md:w-56" />
      </div>

      <Section id="articles-02-stories" copy={stories}>
        <div className="flex flex-col gap-8">
          <Articles02Feature item={stories.feature} />
          <ul className="grid grid-cols-1 gap-8 border-t pt-8 md:grid-cols-2 md:gap-x-10">
            {stories.items.map((item) => (
              <li key={item.href}>
                <Articles02Row item={item} />
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="articles-02-media" copy={media}>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {media.items.map((item) => (
            <li key={item.href}>
              <Articles02Media item={item} videoLabel={media.videoLabel} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="articles-02-latest" copy={latest}>
        <Articles02List items={latest.items} loadMore={latest.loadMore} />
      </Section>
    </div>
  )
}
