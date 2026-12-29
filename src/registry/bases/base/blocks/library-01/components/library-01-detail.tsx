import * as React from "react"
import { ArrowLeftIcon, BookOpenIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BookCover } from "@/components/atom/book-cover"
import type { Library01Dictionary } from "@/registry/bases/base/blocks/library-01/components/library-01"
import { Library01Shelf } from "@/registry/bases/base/blocks/library-01/components/library-01-shelf"

export function Library01Detail({
  ref,
  dictionary,
  lang,
  shelf,
  colorOf,
  bookId,
  onOpen,
  onBack,
  onRead,
}: {
  ref: React.Ref<HTMLElement>
  dictionary: Library01Dictionary
  lang: "en" | "ar"
  shelf: Library01Dictionary["shelves"][number]
  colorOf: (id: string) => string
  bookId: string
  onOpen: (id: string) => void
  onBack: () => void
  onRead?: (id: string) => void
}) {
  const titleId = React.useId()
  const index = shelf.books.findIndex((book) => book.id === bookId)
  const book = shelf.books[index]
  const locale = lang === "ar" ? "ar-u-nu-arab" : "en"
  const number = new Intl.NumberFormat(locale)
  const year = new Intl.NumberFormat(locale, { useGrouping: false })

  const facts = [
    [dictionary.labels.author, book.author],
    [dictionary.labels.subject, shelf.title],
    [dictionary.labels.pages, number.format(book.pages)],
    [dictionary.labels.year, year.format(book.year)],
  ]

  return (
    <article
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      className="scroll-mt-4 outline-none motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300"
    >
      <div className="mx-auto max-w-6xl space-y-10 px-4 md:px-6">
        <Button variant="ghost" size="lg" className="-ms-3" onClick={onBack}>
          <ArrowLeftIcon aria-hidden="true" className="rtl:rotate-180" />
          {dictionary.back}
        </Button>

        <div
          style={{ backgroundColor: colorOf(book.id) }}
          className="!mt-4 flex flex-col items-center gap-8 rounded-3xl bg-linear-to-b from-black/30 to-black/30 px-6 py-10 text-white md:flex-row md:gap-12 md:p-12"
        >
          <div className="w-44 shrink-0 md:w-56">
            <BookCover
              title={book.title}
              author={book.author}
              color={colorOf(book.id)}
              sizes="(min-width: 768px) 224px, 176px"
              className="shadow-2xl ring-1 ring-white/25"
            />
          </div>
          <div className="flex flex-col items-center gap-3 text-center md:items-start md:text-start">
            <h2 id={titleId} className="font-heading text-3xl font-bold text-balance md:text-5xl">
              {book.title}
            </h2>
            <p className="text-lg text-white/80">{book.author}</p>
            <Button
              size="lg"
              className="mt-3 h-12 rounded-full bg-white px-7 text-base text-black hover:bg-white/90"
              onClick={() => onRead?.(book.id)}
            >
              <BookOpenIcon aria-hidden="true" />
              {dictionary.read}
            </Button>
          </div>
        </div>

        <div className="grid gap-10 md:grid-cols-5 md:gap-12">
          <section className="md:col-span-3">
            <h3 className="text-xl font-semibold">{dictionary.about}</h3>
            <p className="mt-3 text-lg leading-8 text-pretty text-muted-foreground">
              {book.about}
            </p>
          </section>
          <section className="md:col-span-2">
            <h3 className="text-xl font-semibold">{dictionary.facts}</h3>
            <dl className="mt-3 divide-y border-y">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 py-3 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-end font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      <div className="mt-12">
        <Library01Shelf
          heading={dictionary.more}
          // The rest of the shelf, starting with the neighbour.
          books={[...shelf.books.slice(index + 1), ...shelf.books.slice(0, index)]}
          colorOf={colorOf}
          onOpen={onOpen}
        />
      </div>
    </article>
  )
}
