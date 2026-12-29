"use client"

import { Tabs } from "@base-ui/react/tabs"
import { ArrowRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MediaFrame } from "@/components/atom/media-frame"

export type Features05Item = {
  key: string
  title: string
  badge: string
  description: string
  image?: string
  imageAlt?: string
  rows: { label: string; line: string; sub?: string }[]
}

export type Features05Dictionary = {
  title: string
  description: string
  tabsLabel: string
  items: Features05Item[]
  more: { label: string; href: string }
}

/** A list of offers that switches a large media and detail panel. */
export function Features05({
  dictionary,
  lang,
  onSelect,
  className,
}: {
  dictionary: Features05Dictionary
  lang: "en" | "ar"
  onSelect?: (key: string) => void
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"

  return (
    <section
      dir={dir}
      className={cn("mx-auto w-full max-w-6xl px-4 py-12 md:py-20", className)}
    >
      <header className="mb-8 flex max-w-2xl flex-col gap-2">
        <h2 className="font-heading text-3xl font-bold text-balance md:text-4xl">
          {dictionary.title}
        </h2>
        <p className="text-muted-foreground md:text-lg">
          {dictionary.description}
        </p>
      </header>

      {/* The ui Tabs wrapper does not forward orientation, so arrow keys need the primitive root. */}
      <Tabs.Root
        orientation="vertical"
        defaultValue={dictionary.items[0]?.key}
        onValueChange={(value) => onSelect?.(String(value))}
        className="group/tabs flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8"
      >
        <div className="flex flex-col gap-4 lg:w-80 lg:shrink-0">
          <TabsList
            aria-label={dictionary.tabsLabel}
            activateOnFocus
            className="w-full items-stretch gap-2 bg-transparent p-0"
          >
            {dictionary.items.map((item) => (
              <TabsTrigger
                key={item.key}
                value={item.key}
                className="group/offer h-auto flex-none flex-col items-start gap-2 rounded-xl border-border p-4 text-start whitespace-normal data-active:bg-muted data-active:shadow-none dark:data-active:bg-muted"
              >
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="text-lg font-semibold text-foreground">
                    {item.title}
                  </span>
                  <Badge variant="outline">{item.badge}</Badge>
                </span>
                <span className="hidden text-sm font-normal text-muted-foreground group-data-active/offer:block">
                  {item.description}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          <Button
            variant="link"
            className="h-11 self-start px-4"
            nativeButton={false}
            render={<a href={dictionary.more.href} />}
          >
            {dictionary.more.label}
            <ArrowRightIcon data-icon="inline-end" className="rtl:rotate-180" />
          </Button>
        </div>

        {dictionary.items.map((item) => (
          <TabsContent
            key={item.key}
            value={item.key}
            className="min-w-0 rounded-2xl border bg-card p-3 text-card-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:animate-in motion-safe:fade-in md:p-4"
          >
            <MediaFrame
              src={item.image}
              alt={item.imageAlt}
              ratio="16/9"
              sizes="(min-width: 1024px) 50vw, 100vw"
            />
            <dl className="mt-2 divide-y px-2">
              {item.rows.map((row) => (
                <div
                  key={row.label}
                  className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4"
                >
                  <dt className="text-sm text-muted-foreground">{row.label}</dt>
                  <dd>
                    <span className="block text-base font-medium">
                      {row.line}
                    </span>
                    {row.sub && (
                      <span className="block text-sm text-muted-foreground">
                        {row.sub}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </TabsContent>
        ))}
      </Tabs.Root>
    </section>
  )
}
