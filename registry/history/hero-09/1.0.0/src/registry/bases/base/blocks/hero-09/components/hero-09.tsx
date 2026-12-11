import { ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type HeroDictionary = {
  badge: { label: string; href: string }
  title: string
  lead: string
  primary: { label: string; href: string }
  secondary: { label: string; href: string }
}

/**
 * Centered, full-viewport hero: a pill link above a large headline, a short
 * lead paragraph and two calls to action.
 */
export function Hero({
  dictionary,
  lang,
  className,
}: {
  dictionary: HeroDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"

  return (
    <section
      dir={dir}
      className={cn(
        "flex min-h-svh flex-col items-center justify-center px-4 py-16 text-center",
        className
      )}
    >
      <div className="flex max-w-4xl flex-col items-center gap-6">
        <a
          href={dictionary.badge.href}
          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {dictionary.badge.label}
          <ArrowUpRight aria-hidden="true" className="size-3.5 rtl:-scale-x-100" />
        </a>
        <h1 className="font-heading text-4xl leading-tight font-bold text-balance md:text-7xl md:leading-[1.1]">
          {dictionary.title}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg sm:leading-8">
          {dictionary.lead}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <Button
            size="lg"
            className="h-11 px-6 text-base"
            nativeButton={false}
            render={<a href={dictionary.primary.href} />}
          >
            {dictionary.primary.label}
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="h-11 px-6 text-base"
            nativeButton={false}
            render={<a href={dictionary.secondary.href} />}
          >
            {dictionary.secondary.label}
          </Button>
        </div>
      </div>
    </section>
  )
}
