import * as React from "react"

import { BookCover } from "@/components/atom/book-cover"
import type { Library01Book } from "@/registry/bases/base/blocks/library-01/components/library-01"

// Deep enough for the white lettering of a drawn cover, in either theme.
const inks = [
  "oklch(0.4 0.08 155)",
  "oklch(0.45 0.13 35)",
  "oklch(0.38 0.09 255)",
  "oklch(0.47 0.09 75)",
  "oklch(0.36 0.09 320)",
  "oklch(0.42 0.07 200)",
  "oklch(0.3 0.02 260)",
  "oklch(0.44 0.12 12)",
]

/** A book keeps one colour wherever it is shown. */
export function colorFor(shelves: { books: { id: string }[] }[], id: string) {
  const index = shelves.flatMap((shelf) => shelf.books).findIndex((book) => book.id === id)
  return inks[index % inks.length]
}

/** One row of covers that runs off the edge; its start lines up with the headings. */
export function Library01Shelf({
  heading,
  books,
  colorOf,
  onOpen,
}: {
  heading: string
  books: Library01Book[]
  colorOf: (id: string) => string
  onOpen: (id: string, origin: HTMLButtonElement) => void
}) {
  const id = React.useId()

  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mx-auto max-w-6xl px-4 text-xl font-semibold md:px-6">
        {heading}
      </h3>
      <ul className="mt-2 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:scroll-px-[max(1.5rem,calc((100%-72rem)/2+1.5rem))] md:gap-6 md:px-[max(1.5rem,calc((100%-72rem)/2+1.5rem))]">
        {books.map((book) => (
          <li key={book.id} className="w-36 shrink-0 snap-start md:w-44">
            <button
              type="button"
              data-book={book.id}
              aria-label={`${book.title} · ${book.author}`}
              onClick={(event) => onOpen(book.id, event.currentTarget)}
              className="block w-full cursor-pointer rounded-md transition-transform outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:hover:-translate-y-1"
            >
              <BookCover
                title={book.title}
                author={book.author}
                color={colorOf(book.id)}
                sizes="(min-width: 768px) 176px, 144px"
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
