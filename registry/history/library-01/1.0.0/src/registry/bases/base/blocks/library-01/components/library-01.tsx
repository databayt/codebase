"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Library01Detail } from "@/registry/bases/base/blocks/library-01/components/library-01-detail"
import {
  colorFor,
  Library01Shelf,
} from "@/registry/bases/base/blocks/library-01/components/library-01-shelf"

export type Library01Book = {
  id: string
  title: string
  author: string
  about: string
  pages: number
  year: number
}

export type Library01Dictionary = {
  title: string
  description: string
  back: string
  read: string
  about: string
  facts: string
  labels: Record<"author" | "subject" | "pages" | "year", string>
  more: string
  shelves: { id: string; title: string; books: Library01Book[] }[]
}

/** Shelves of covers; a chosen book opens in their place and Back returns to it. */
export function Library01({
  dictionary,
  lang,
  onOpen,
  onBack,
  onRead,
  className,
}: {
  dictionary: Library01Dictionary
  lang: "en" | "ar"
  onOpen?: (id: string) => void
  onBack?: () => void
  onRead?: (id: string) => void
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const [openId, setOpenId] = React.useState<string | null>(null)
  const origin = React.useRef<HTMLButtonElement | null>(null)
  const detail = React.useRef<HTMLElement>(null)

  const colorOf = (id: string) => colorFor(dictionary.shelves, id)
  const shelf = dictionary.shelves.find((row) =>
    row.books.some((book) => book.id === openId)
  )

  React.useEffect(() => {
    if (openId) {
      detail.current?.focus({ preventScroll: true })
      detail.current?.scrollIntoView({ block: "start" })
    } else {
      origin.current?.focus()
    }
  }, [openId])

  const open = (id: string) => {
    setOpenId(id)
    onOpen?.(id)
  }

  return (
    <div dir={dir} className={cn("w-full overflow-x-clip py-10 md:py-16", className)}>
      {/* Kept mounted, so the shelf is as it was left. */}
      <div hidden={!!shelf} className="space-y-8">
        <header className="mx-auto max-w-6xl px-4 md:px-6">
          <h2 className="font-heading text-3xl font-bold text-balance md:text-4xl">
            {dictionary.title}
          </h2>
          <p className="mt-2 text-muted-foreground">{dictionary.description}</p>
        </header>
        {dictionary.shelves.map((row) => (
          <Library01Shelf
            key={row.id}
            heading={row.title}
            books={row.books}
            colorOf={colorOf}
            onOpen={(id, button) => {
              origin.current = button
              open(id)
            }}
          />
        ))}
      </div>

      {shelf && (
        <Library01Detail
          key={openId}
          ref={detail}
          dictionary={dictionary}
          lang={lang}
          shelf={shelf}
          colorOf={colorOf}
          bookId={openId!}
          onOpen={open}
          onBack={() => {
            setOpenId(null)
            onBack?.()
          }}
          onRead={onRead}
        />
      )}
    </div>
  )
}
