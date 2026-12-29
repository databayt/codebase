import { MapPinIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Price } from "@/components/atom/price"
import type { Team02Dictionary } from "@/registry/bases/base/blocks/team-02/components/team-02"

export type Team02Guide = {
  id: string
  initials: string
  name: string
  role: string
  place: string
  badge: string
  tours: number
  /** Day rate in US dollars. */
  rate: number
  tags: string[]
  href: string
}

// The link takes the card's two colours swapped, so it reads on every surface.
const tones = [
  { card: "bg-primary text-primary-foreground", link: "bg-primary-foreground text-primary" },
  { card: "bg-muted text-foreground", link: "bg-foreground text-background" },
  { card: "border bg-card text-card-foreground", link: "bg-primary text-primary-foreground" },
]

export function Team02Card({
  guide,
  tone,
  dictionary,
  lang,
  onSelect,
}: {
  guide: Team02Guide
  tone: number
  dictionary: Team02Dictionary
  lang: "en" | "ar"
  onSelect?: (id: string) => void
}) {
  const locale = lang === "ar" ? "ar-u-nu-arab" : "en"
  const colors = tones[tone % tones.length]

  return (
    <article className={cn("flex w-full flex-col gap-6 rounded-3xl p-6 md:p-7", colors.card)}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full border border-current/25 text-sm font-semibold"
        >
          {guide.initials}
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold">{guide.name}</h3>
          <p className="truncate text-sm opacity-75">{guide.role}</p>
        </div>
      </div>

      <p className="py-4">
        <span className="block font-heading text-8xl leading-none font-bold tabular-nums">
          {new Intl.NumberFormat(locale).format(guide.tours)}
        </span>
        <span className="mt-2 block text-sm opacity-75">{dictionary.tours}</span>
      </p>

      <div className="flex flex-col items-start gap-3">
        <Badge variant="outline" className="border-current/30 text-current">
          {guide.badge}
        </Badge>
        <p className="flex items-center gap-1.5 text-sm">
          <MapPinIcon aria-hidden="true" className="size-4 shrink-0 opacity-75" />
          {guide.place}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {guide.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-current/10 px-3 py-1 text-xs">
              <span>{tag}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-current/15 pt-5">
        <p className="flex flex-col">
          <Price amount={guide.rate} locale={locale} className="text-xl font-semibold" />
          <span className="text-xs opacity-75">{dictionary.perDay}</span>
        </p>
        <a
          href={guide.href}
          draggable={false}
          aria-label={`${dictionary.profile} · ${guide.name}`}
          onClick={() => onSelect?.(guide.id)}
          className={cn(
            "flex h-11 items-center rounded-full px-5 text-sm font-medium transition-opacity outline-none hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            colors.link
          )}
        >
          {dictionary.profile}
        </a>
      </div>
    </article>
  )
}
