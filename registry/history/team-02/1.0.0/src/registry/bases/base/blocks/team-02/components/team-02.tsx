"use client"

import * as React from "react"
import { ArrowRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Team02Card,
  type Team02Guide,
} from "@/registry/bases/base/blocks/team-02/components/team-02-card"
import { Team02Rail } from "@/registry/bases/base/blocks/team-02/components/team-02-rail"

export type Team02Dictionary = {
  title: string
  subtitle: string
  viewAll: { label: string; href: string }
  tours: string
  perDay: string
  profile: string
  guides: Team02Guide[]
}

/** A heading above a full-width row of tall profile cards. */
export function Team02({
  dictionary,
  lang,
  onSelect,
  className,
}: {
  dictionary: Team02Dictionary
  lang: "en" | "ar"
  onSelect?: (id: string) => void
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const titleId = React.useId()

  return (
    <section
      dir={dir}
      aria-labelledby={titleId}
      className={cn("w-full py-16 md:py-24", className)}
    >
      <header className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-4 md:px-6">
        <div className="max-w-xl">
          <h2 id={titleId} className="font-heading text-3xl font-bold text-balance md:text-5xl">
            {dictionary.title}
          </h2>
          <p className="mt-3 text-pretty text-muted-foreground md:text-lg">
            {dictionary.subtitle}
          </p>
        </div>
        <Button
          variant="link"
          size="lg"
          nativeButton={false}
          render={<a href={dictionary.viewAll.href} />}
          className="px-0 text-base"
        >
          {dictionary.viewAll.label}
          <ArrowRightIcon aria-hidden="true" className="rtl:rotate-180" />
        </Button>
      </header>

      <Team02Rail labelledBy={titleId}>
        {dictionary.guides.map((guide, index) => (
          <li key={guide.id} className="flex w-72 shrink-0 md:w-80">
            <Team02Card
              guide={guide}
              tone={index}
              dictionary={dictionary}
              lang={lang}
              onSelect={onSelect}
            />
          </li>
        ))}
      </Team02Rail>
    </section>
  )
}
