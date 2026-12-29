"use client"

import * as React from "react"
import { Tabs } from "@base-ui/react/tabs"

import { cn } from "@/lib/utils"

export type HowItWorks03Dictionary = {
  title: string
  subtitle: string
  tabsLabel: string
  audiences: {
    key: string
    label: string
    /** Shown only while this card is selected. */
    hint: string
    steps: { title: string; body: string }[]
  }[]
}

/** Two large audience cards that switch the numbered steps beside them. */
export function HowItWorks03({
  dictionary,
  lang,
  onSelect,
  className,
}: {
  dictionary: HowItWorks03Dictionary
  lang: "en" | "ar"
  onSelect?: (key: string) => void
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const number = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-arab" : "en")

  return (
    <section dir={dir} className={cn("mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-24", className)}>
      <header className="max-w-2xl">
        <h2 className="font-heading text-3xl font-bold text-balance md:text-5xl">
          {dictionary.title}
        </h2>
        <p className="mt-4 text-pretty text-muted-foreground md:text-lg">
          {dictionary.subtitle}
        </p>
      </header>

      {/* The ui Tabs wrapper does not forward orientation, so arrow keys need the primitive root. */}
      <Tabs.Root
        orientation="vertical"
        defaultValue={dictionary.audiences[0]?.key}
        onValueChange={(value) => onSelect?.(String(value))}
        className="mt-10 grid gap-10 md:mt-16 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-start md:gap-16"
      >
        <Tabs.List
          aria-label={dictionary.tabsLabel}
          activateOnFocus
          className="flex flex-col gap-3 md:sticky md:top-6"
        >
          {dictionary.audiences.map((audience) => (
            <Tabs.Tab
              key={audience.key}
              value={audience.key}
              className="group flex min-h-28 cursor-pointer flex-col justify-center gap-2 rounded-2xl border bg-card p-6 text-start transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-active:border-primary data-active:bg-primary data-active:text-primary-foreground data-active:hover:bg-primary md:min-h-36 md:p-8"
            >
              <span className="text-xl font-semibold md:text-2xl">
                {audience.label}
              </span>
              <span className="hidden text-sm opacity-80 group-data-active:block md:text-base">
                {audience.hint}
              </span>
            </Tabs.Tab>
          ))}
        </Tabs.List>

        {dictionary.audiences.map((audience) => (
          <Tabs.Panel
            key={audience.key}
            value={audience.key}
            className="rounded-2xl outline-none data-ending-style:hidden focus-visible:ring-2 focus-visible:ring-ring motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300"
          >
            <ol>
              {audience.steps.map((step, index) => (
                <li key={step.title} className="group flex gap-5">
                  <div aria-hidden="true" className="flex flex-col items-center">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-lg font-bold tabular-nums">
                      {number.format(index + 1)}
                    </span>
                    <span className="my-2 w-px flex-1 bg-border group-last:hidden" />
                  </div>
                  <div className="min-w-0 pt-2 pb-8 group-last:pb-0">
                    <h3 className="text-lg font-semibold md:text-xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-md text-pretty text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </section>
  )
}
