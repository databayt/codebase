"use client"

import * as React from "react"
import { Minus, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { fill, type BookReaderStrings } from "./dictionary"
import { LINES, SIZES, THEMES, WIDTHS, type Settings } from "./settings"
import { find, textsOf, type Range } from "./text"
import type { Book, BookBlock, BookChapter } from "./types"

export type SearchHit = Range & { chapterId: string; blockId: string; item?: number; before: string; hit: string; after: string }

const MOST = 100

export function searchBook(chapters: BookChapter[], blocksOf: (c: BookChapter) => BookBlock[] | undefined, query: string) {
  const found: SearchHit[] = []
  for (const chapter of chapters) {
    for (const block of blocksOf(chapter) ?? []) {
      for (const { text, item } of textsOf(block)) {
        for (const range of find(text, query, MOST - found.length)) {
          found.push({
            ...range,
            chapterId: chapter.id,
            blockId: block.id,
            item,
            before: text.slice(Math.max(0, range.start - 40), range.start),
            hit: text.slice(range.start, range.end),
            after: text.slice(range.end, range.end + 40),
          })
        }
        if (found.length >= MOST) return found
      }
    }
  }
  return found
}

const row =
  "hover:bg-muted focus-visible:ring-ring block min-h-11 w-full rounded-md px-3 py-2 text-start text-sm outline-none focus-visible:ring-2"

type BookProps = { book: Book; dir: "ltr" | "rtl"; t: BookReaderStrings }

export function Contents({ book, dir, openId, onOpen }: BookProps & { openId: string; onOpen: (id: string) => void }) {
  return (
    <ol className="m-0 list-none p-0" dir={dir} lang={book.lang}>
      {book.chapters.map((chapter) => (
        <li key={chapter.id} className="m-0">
          <button
            type="button"
            aria-current={chapter.id === openId ? "true" : undefined}
            onClick={() => onOpen(chapter.id)}
            className={cn(row, chapter.id === openId && "bg-muted font-semibold")}
          >
            {chapter.title}
          </button>
        </li>
      ))}
    </ol>
  )
}

export function Search({
  book,
  dir,
  t,
  query,
  onQuery,
  blocksOf,
  onHit,
}: BookProps & {
  query: string
  onQuery: (value: string) => void
  blocksOf: (c: BookChapter) => BookBlock[] | undefined
  onHit: (hit: SearchHit) => void
}) {
  const wanted = React.useDeferredValue(query)
  const hits = searchBook(book.chapters, blocksOf, wanted)
  const partial = book.chapters.some((c) => !blocksOf(c))
  return (
    <div className="space-y-2">
      <input
        type="search"
        dir="auto"
        value={query}
        maxLength={100}
        aria-label={t.searchLabel}
        placeholder={t.searchLabel}
        onChange={(e) => onQuery(e.target.value)}
        className="border-input bg-background focus-visible:ring-ring h-10 w-full rounded-md border px-3 text-start text-sm outline-none focus-visible:ring-2"
      />
      <div role="status" className="text-muted-foreground text-xs">
        {wanted.trim().length < 2 ? t.searchShort : hits.length ? fill(t.searchCount, { n: String(hits.length) }) : t.searchNone}
        {partial ? ` ${t.searchPartial}` : ""}
      </div>
      <ul className="m-0 list-none p-0">
        {hits.map((hit, i) => (
          <li key={i} className="m-0">
            <button type="button" data-result={i} onClick={() => onHit(hit)} className={row}>
              <span className="text-muted-foreground block text-xs">{book.chapters.find((c) => c.id === hit.chapterId)?.title}</span>
              <span dir={dir} lang={book.lang} className="block break-words">
                {hit.before}
                <mark className="bg-primary/25 text-foreground">{hit.hit}</mark>
                {hit.after}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export type Listed = { id: string; chapterId: string; blockId: string; text: string; note?: string }

export function Marks({
  title,
  empty,
  list,
  book,
  dir,
  t,
  busy,
  onOpen,
  onRemove,
}: BookProps & {
  title: string
  empty: string
  list: Listed[]
  busy: ReadonlySet<string>
  onOpen: (mark: Listed) => void
  onRemove?: (id: string) => void
}) {
  return (
    <div className="space-y-1">
      <div className="text-sm font-semibold">{title}</div>
      {list.length === 0 ? <div className="text-muted-foreground text-sm">{empty}</div> : null}
      <ul className="m-0 list-none p-0">
        {list.map((mark) => (
          <li key={mark.id} className="m-0 flex items-start gap-1">
            <button type="button" data-record={mark.id} onClick={() => onOpen(mark)} className={cn(row, "min-w-0 flex-1")}>
              <span className="text-muted-foreground block text-xs">{book.chapters.find((c) => c.id === mark.chapterId)?.title}</span>
              <span dir={dir} lang={book.lang} className="line-clamp-2 break-words">
                {mark.text}
              </span>
              {mark.note ? (
                <span dir="auto" className="text-muted-foreground block text-start break-words italic">
                  {mark.note}
                </span>
              ) : null}
            </button>
            {onRemove ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={fill(t.remove, { text: mark.text.slice(0, 40) })}
                disabled={busy.has(mark.id)}
                onClick={() => onRemove(mark.id)}
              >
                <Trash2 className="size-4" />
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Choices<V extends string | number>({
  label,
  value,
  options,
  onPick,
}: {
  label: string
  value: V
  options: { value: V; label: string }[]
  onPick: (value: V) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground w-28 text-sm">{label}</span>
      {options.map((option) => (
        <Button
          key={option.value}
          size="sm"
          variant={option.value === value ? "default" : "outline"}
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}

export function SettingsPanel({
  settings,
  onChange,
  t,
}: {
  settings: Settings
  onChange: (change: Partial<Settings>) => void
  t: BookReaderStrings
}) {
  const step = (by: number) => onChange({ size: Math.max(0, Math.min(SIZES.length - 1, settings.size + by)) })
  return (
    <div className="space-y-3">
      <div role="group" aria-label={t.textSize} className="flex items-center gap-2">
        <span className="text-muted-foreground w-28 text-sm">{t.textSize}</span>
        <Button size="icon" variant="outline" aria-label={t.smaller} disabled={settings.size === 0} onClick={() => step(-1)}>
          <Minus className="size-4" />
        </Button>
        <span data-slot="book-size" className="w-8 text-center text-sm tabular-nums">
          {SIZES[settings.size]}
        </span>
        <Button size="icon" variant="outline" aria-label={t.larger} disabled={settings.size === SIZES.length - 1} onClick={() => step(1)}>
          <Plus className="size-4" />
        </Button>
      </div>
      <Choices
        label={t.lineHeight}
        value={settings.line}
        options={LINES.map((_, i) => ({ value: i, label: [t.tight, t.normal, t.loose][i] }))}
        onPick={(line) => onChange({ line })}
      />
      <Choices
        label={t.theme}
        value={settings.theme}
        options={THEMES.map((value) => ({ value, label: t[value] }))}
        onPick={(theme) => onChange({ theme })}
      />
      <Choices
        label={t.width}
        value={settings.width}
        options={WIDTHS.map((value) => ({ value, label: t[value] }))}
        onPick={(width) => onChange({ width })}
      />
    </div>
  )
}
