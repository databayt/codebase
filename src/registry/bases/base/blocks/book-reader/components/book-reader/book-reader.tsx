"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Bookmark as BookmarkIcon, ChevronLeft, ChevronRight, Highlighter, List, Search as SearchIcon, Settings2, StickyNote, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { BlockView, type Hit } from "./block-view"
import { BOOK_READER_DICTIONARY, fill, type BookReaderLang, type BookReaderStrings } from "./dictionary"
import { Contents, Marks, Search, SettingsPanel, type Listed, type SearchHit } from "./panels"
import { LINES, SIZES, themeStyle, useStored } from "./settings"
import { directionOf, find, textsOf } from "./text"
import type {
  AddBookmarkRequest,
  AddHighlightRequest,
  Answer,
  Book,
  Bookmark,
  ChapterResult,
  Created,
  Highlight,
  Place,
  PositionReport,
} from "./types"
import { useChapters } from "./use-chapters"
import { useKeepFocus } from "./use-keep-focus"
import { usePosition } from "./use-position"
import { useRecords } from "./use-records"

export type BookReaderProps = {
  book: Book
  /** Where the reader was, from your server. Used when the book opens. */
  position?: Place | null
  loadChapter?: (chapterId: string) => Promise<ChapterResult>
  onPositionChange?: (place: PositionReport) => Promise<Answer>
  bookmarks?: Bookmark[]
  onAddBookmark?: (request: AddBookmarkRequest) => Promise<Created>
  onRemoveBookmark?: (request: { bookId: string; id: string }) => Promise<Answer>
  highlights?: Highlight[]
  onAddHighlight?: (request: AddHighlightRequest) => Promise<Created>
  onRemoveHighlight?: (request: { bookId: string; id: string }) => Promise<Answer>
  /** Where this device keeps settings and places. */
  storageKey?: string
  /** Language of the controls. Defaults to the `[lang]` route param, then English. */
  lang?: BookReaderLang
  strings?: Partial<BookReaderStrings>
  className?: string
}

const NO_BOOKMARKS: Bookmark[] = []
const NO_HIGHLIGHTS: Highlight[] = []
const NO_HITS: Hit[] = []
const never = () => () => {}

/** Waits for the device's storage, so the book opens once, at the right place. */
export function BookReader(props: BookReaderProps) {
  const ready = React.useSyncExternalStore(never, () => true, () => false)
  return <Reader key={`${props.book.id}:${ready}`} ready={ready} {...props} />
}

type Panel = "contents" | "search" | "marks" | "settings"
type Selection = { chapterId: string; blockId: string; item?: number; start: number; end: number; quote: string }

function Reader({
  ready,
  book,
  position,
  loadChapter,
  onPositionChange,
  bookmarks = NO_BOOKMARKS,
  onAddBookmark,
  onRemoveBookmark,
  highlights = NO_HIGHLIGHTS,
  onAddHighlight,
  onRemoveHighlight,
  storageKey = "book-reader",
  lang,
  strings,
  className,
}: BookReaderProps & { ready: boolean }) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...BOOK_READER_DICTIONARY[locale], ...strings }
  const dir = book.dir ?? directionOf(book.lang)
  const [stored, store] = useStored(storageKey)

  const [start] = React.useState(() => {
    const place = position ?? stored.places.get(book.id)
    return place && book.chapters.some((c) => c.id === place.chapterId) ? place : null
  })
  const [open, setOpen] = React.useState(start?.chapterId ?? book.chapters[0]?.id ?? "")
  const [here, setHere] = React.useState({ blockId: start?.blockId ?? "", share: 0 })
  const [panel, setPanel] = React.useState<Panel | null>(null)
  const [query, setQuery] = React.useState("")
  const [hit, setHit] = React.useState<SearchHit | null>(null)
  const [selection, setSelection] = React.useState<Selection | null>(null)
  const [note, setNote] = React.useState("")
  const [failure, setFailure] = React.useState("")

  const index = Math.max(0, book.chapters.findIndex((c) => c.id === open))
  const chapter = book.chapters[index]
  const chapters = useChapters(book.chapters, ready ? (chapter?.id ?? "") : "", loadChapter)
  const blocks = chapter ? chapters.blocksOf(chapter) : undefined
  const marks = useRecords(bookmarks)
  const lines = useRecords(highlights)

  const area = React.useRef<HTMLDivElement>(null)
  const toolbar = React.useRef<HTMLDivElement>(null)
  // The text is inert while a panel is over it, so focus waits for the panel to go.
  const toText = React.useRef(false)
  React.useEffect(() => {
    if (!toText.current || panel) return
    toText.current = false
    area.current?.focus({ preventScroll: true })
  })
  const progress = Math.round(((index + here.share) / Math.max(1, book.chapters.length)) * 100)

  const { go } = usePosition({
    area,
    start: start?.blockId ?? null,
    layout: `${ready} ${chapter?.id} ${!!blocks} ${stored.size} ${stored.line} ${stored.width}`,
    report: onPositionChange,
    onPlace(blockId, share) {
      if (!ready || !chapter) return null
      setHere((old) => (old.blockId === blockId && old.share === share ? old : { blockId, share }))
      const place = { chapterId: chapter.id, blockId }
      const kept = stored.places.get(book.id)
      if (kept?.chapterId !== place.chapterId || kept.blockId !== blockId) {
        store((data) => {
          data.places.delete(book.id)
          data.places.set(book.id, place)
        })
      }
      return { bookId: book.id, ...place, progress: Math.round(((index + share) / book.chapters.length) * 1000) / 1000 }
    },
  })

  function show(chapterId: string, blockId: string | null = null, found: SearchHit | null = null) {
    go(blockId)
    setOpen(chapterId)
    setHere({ blockId: blockId ?? "", share: 0 })
    setHit(found)
    setSelection(null)
    setFailure("")
    setPanel(null)
    toText.current = true
  }

  function toggle(name: Panel) {
    setPanel((now) => (now === name ? null : name))
  }

  const closePanel = () => {
    const button = toolbar.current?.querySelector<HTMLElement>(`[data-panel="${panel}"]`)
    setPanel(null)
    button?.focus()
  }

  React.useEffect(() => {
    const changed = () => {
      const chosen = document.getSelection()
      if (!chosen || chosen.isCollapsed || !chosen.rangeCount) return
      const range = chosen.getRangeAt(0)
      const from = range.startContainer
      const holder = (from instanceof Element ? from : from.parentElement)?.closest<HTMLElement>("[data-text]")
      if (!holder || !area.current?.contains(holder) || !chapter) return
      const before = document.createRange()
      before.selectNodeContents(holder)
      before.setEnd(range.startContainer, range.startOffset)
      const startAt = before.toString().length
      // A highlight stays inside one paragraph: what runs past it is left off.
      if (holder.contains(range.endContainer)) before.setEnd(range.endContainer, range.endOffset)
      else before.selectNodeContents(holder)
      const end = before.toString().length
      const quote = (holder.textContent ?? "").slice(startAt, end)
      if (!quote.trim()) return
      const item = holder.dataset.item === undefined ? undefined : Number(holder.dataset.item)
      const next = { chapterId: chapter.id, blockId: holder.dataset.text!, item, start: startAt, end, quote }
      // The browser repeats itself: the same words are the same selection.
      setSelection((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
    }
    document.addEventListener("selectionchange", changed)
    return () => document.removeEventListener("selectionchange", changed)
  }, [chapter])

  const blockNow = blocks?.find((b) => b.id === here.blockId) ?? blocks?.[0]
  const marked = marks.list.find((m) => m.chapterId === chapter?.id && m.blockId === blockNow?.id)
  const marking = marks.busy.size > 0
  const [saving, setSaving] = React.useState<Selection | null>(null)
  const highlighting = !!selection && saving === selection
  const latest = React.useRef(selection)
  React.useEffect(() => {
    latest.current = selection
  })
  const noteBar = React.useRef<HTMLDivElement>(null)
  useKeepFocus(marking)
  useKeepFocus(highlighting, area)

  async function bookmark() {
    if (!chapter || !blockNow) return
    setFailure("")
    const place = { chapterId: chapter.id, blockId: blockNow.id }
    const result = marked
      ? await marks.remove(marked.id, () => onRemoveBookmark!({ bookId: book.id, id: marked.id }))
      : await marks.add(JSON.stringify(place), place, (key) => onAddBookmark!({ bookId: book.id, ...place, idempotencyKey: key }))
    if (result && !result.ok) setFailure(result.error ?? (marked ? t.removeFailed : t.saveFailed))
  }

  async function highlight() {
    if (!selection || highlighting) return
    setFailure("")
    setSaving(selection)
    const written = note.trim()
    const { quote, ...where } = selection
    const record = { ...where, note: written || undefined }
    const result = await lines.add(JSON.stringify([selection, written]), record, (key) =>
      onAddHighlight!({ bookId: book.id, quote, ...record, idempotencyKey: key })
    )
    setSaving((now) => (now === selection ? null : now))
    if (!result) return
    if (!result.ok) return setFailure(result.error ?? t.saveFailed)
    // It belongs to what was saved, whatever is selected by now.
    setNote((now) => (now.trim() === written ? "" : now))
    if (latest.current !== selection) return
    const at = document.activeElement
    if (!at || at === document.body || noteBar.current?.contains(at)) area.current?.focus({ preventScroll: true })
    setSelection(null)
  }

  async function removeRecord(kind: "bookmark" | "highlight", id: string) {
    setFailure("")
    toolbar.current?.querySelector<HTMLElement>(`[data-panel="marks"]`)?.focus()
    const result =
      kind === "bookmark"
        ? await marks.remove(id, () => onRemoveBookmark!({ bookId: book.id, id }))
        : await lines.remove(id, () => onRemoveHighlight!({ bookId: book.id, id }))
    if (result && !result.ok) setFailure(result.error ?? t.removeFailed)
  }

  function textAt(place: Place & { item?: number; start?: number; end?: number }) {
    const owner = book.chapters.find((c) => c.id === place.chapterId)
    const block = owner && chapters.blocksOf(owner)?.find((b) => b.id === place.blockId)
    const text = block && textsOf(block).find((x) => x.item === place.item)?.text
    const first = block && textsOf(block)[0]?.text
    return (place.start === undefined ? first : text?.slice(place.start, place.end))?.slice(0, 120)
  }
  const listed = <T extends Place & { id: string }>(records: T[]): Listed[] =>
    records
      .filter((r) => book.chapters.some((c) => c.id === r.chapterId))
      .map((r) => ({ ...r, text: textAt(r) ?? book.chapters.find((c) => c.id === r.chapterId)!.title }))

  const tools: [Panel, string, React.ReactNode][] = [
    ["contents", t.contents, <List key="i" className="size-5" />],
    ["search", t.search, <SearchIcon key="i" className="size-5" />],
    ...(onAddBookmark || onAddHighlight || bookmarks.length || highlights.length
      ? ([["marks", t.marks, <StickyNote key="i" className="size-5" />]] as [Panel, string, React.ReactNode][])
      : []),
    ["settings", t.settings, <Settings2 key="i" className="size-5" />],
  ]
  const panelProps = { book, dir, t }
  const measure = stored.width === "narrow" ? "max-w-xl" : "max-w-4xl"

  return (
    <section
      data-slot="book-reader"
      data-theme={stored.theme}
      aria-label={t.reader}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      style={themeStyle(stored.theme)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && panel) closePanel()
      }}
      className={cn("bg-background text-foreground mx-auto flex w-full max-w-5xl flex-col overflow-hidden rounded-xl border", className)}
    >
      <div ref={toolbar} className="flex flex-wrap items-center gap-1 border-b p-2">
        <div className="min-w-0 flex-1 basis-40 px-2">
          {/* Aligned with the interface, read in the book's direction. */}
          <div className="truncate font-semibold">
            <bdi dir={dir} lang={book.lang}>{book.title}</bdi>
          </div>
          {book.author ? (
            <div className="text-muted-foreground truncate text-xs">
              <bdi dir={dir} lang={book.lang}>{book.author}</bdi>
            </div>
          ) : null}
        </div>
        {tools.map(([name, label, icon]) => (
          <Button
            key={name}
            data-panel={name}
            variant={panel === name ? "secondary" : "ghost"}
            size="icon"
            className="size-10"
            aria-label={label}
            aria-expanded={panel === name}
            onClick={() => toggle(name)}
          >
            {icon}
          </Button>
        ))}
        {onAddBookmark ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            data-slot="book-bookmark"
            aria-label={marked ? t.unbookmark : t.bookmark}
            aria-pressed={!!marked}
            disabled={!blockNow || marking || (!!marked && !onRemoveBookmark)}
            onClick={bookmark}
          >
            <BookmarkIcon className={cn("size-5", marked && "fill-current")} />
          </Button>
        ) : null}
        {onAddHighlight ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={t.highlightThis}
            disabled={!blockNow || !textsOf(blockNow).length}
            onClick={() => {
              const [first] = blockNow ? textsOf(blockNow) : []
              if (!first || !chapter || !blockNow) return
              setSelection({ chapterId: chapter.id, blockId: blockNow.id, item: first.item, start: 0, end: first.text.length, quote: first.text })
            }}
          >
            <Highlighter className="size-5" />
          </Button>
        ) : null}
      </div>

      {failure ? (
        <div role="alert" className="text-destructive border-b px-4 py-2 text-sm">
          {failure}
        </div>
      ) : null}

      <div className="relative">
        {panel ? (
          <div data-slot="book-panel" className="bg-background absolute inset-0 z-10 overflow-y-auto p-4">
            <div className="mx-auto max-w-xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold">{tools.find(([name]) => name === panel)?.[1]}</div>
                <Button variant="ghost" size="icon" aria-label={t.close} onClick={closePanel}>
                  <X className="size-4" />
                </Button>
              </div>
              {panel === "contents" ? (
                <Contents {...panelProps} openId={chapter?.id ?? ""} onOpen={(id) => show(id)} />
              ) : panel === "search" ? (
                <Search
                  {...panelProps}
                  query={query}
                  onQuery={setQuery}
                  blocksOf={chapters.blocksOf}
                  onHit={(found) => show(found.chapterId, found.blockId, found)}
                />
              ) : panel === "settings" ? (
                <SettingsPanel settings={stored} onChange={(change) => store((data) => void Object.assign(data, change))} t={t} />
              ) : (
                <div className="space-y-4">
                  <Marks
                    {...panelProps}
                    title={t.bookmarks}
                    empty={t.noBookmarks}
                    list={listed(marks.list)}
                    busy={marks.busy}
                    onOpen={(m) => show(m.chapterId, m.blockId)}
                    onRemove={onRemoveBookmark ? (id) => void removeRecord("bookmark", id) : undefined}
                  />
                  <Marks
                    {...panelProps}
                    title={t.highlights}
                    empty={t.noHighlights}
                    list={listed(lines.list)}
                    busy={lines.busy}
                    onOpen={(m) => show(m.chapterId, m.blockId)}
                    onRemove={onRemoveHighlight ? (id) => void removeRecord("highlight", id) : undefined}
                  />
                </div>
              )}
            </div>
          </div>
        ) : null}

        <div
          ref={area}
          data-slot="book-text"
          tabIndex={0}
          role="region"
          aria-label={chapter?.title}
          dir={dir}
          lang={book.lang}
          inert={panel !== null}
          className="focus-visible:ring-ring h-[65svh] min-h-80 overflow-y-auto overscroll-contain px-5 outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-inset sm:px-8"
          style={{ fontSize: SIZES[stored.size], lineHeight: LINES[stored.line] }}
        >
          <div className={cn("mx-auto space-y-4 py-6 text-start break-words", measure)}>
            <div role="heading" aria-level={2} className="text-[1.6em] leading-tight font-bold">
              {chapter?.title}
            </div>
            {blocks ? (
              blocks.map((block) => (
                <div key={block.id} data-block={block.id}>
                  <BlockView
                    block={block}
                    highlights={lines.list.filter((h) => h.chapterId === chapter.id && h.blockId === block.id)}
                    // Every match of the query in the block the reader jumped to.
                    hits={
                      hit && hit.chapterId === chapter.id && hit.blockId === block.id
                        ? textsOf(block).flatMap(({ text, item }) => find(text, query).map((r) => ({ ...r, item })))
                        : NO_HITS
                    }
                  />
                </div>
              ))
            ) : chapters.failed ? (
              <div dir={locale === "ar" ? "rtl" : "ltr"} role="alert" className="border-destructive/50 flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
                <span className="text-destructive">{typeof chapters.failed === "string" ? chapters.failed : t.failed}</span>
                <Button size="sm" variant="outline" onClick={() => {
                  chapters.retry()
                  area.current?.focus({ preventScroll: true })
                }}>
                  {t.retry}
                </Button>
              </div>
            ) : (
              <div dir={locale === "ar" ? "rtl" : "ltr"} role="status" className="text-muted-foreground text-sm">
                {!ready || loadChapter ? t.loading : t.unavailable}
              </div>
            )}
          </div>
        </div>
      </div>

      {selection && onAddHighlight ? (
        <div ref={noteBar} data-slot="book-selection" className="space-y-2 border-t p-3">
          <div className="line-clamp-2 text-sm">{fill(t.selected, { text: selection.quote.slice(0, 160) })}</div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              dir="auto"
              value={note}
              readOnly={highlighting}
              maxLength={1000}
              aria-label={t.note}
              placeholder={t.note}
              onChange={(e) => setNote(e.target.value)}
              className="border-input bg-background focus-visible:ring-ring h-9 min-w-0 flex-1 basis-48 rounded-md border px-3 text-start text-sm outline-none focus-visible:ring-2"
            />
            <Button size="sm" disabled={highlighting} onClick={highlight}>
              {highlighting ? t.saving : t.saveHighlight}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelection(null)
                setFailure("")
                area.current?.focus({ preventScroll: true })
              }}
            >
              {t.cancel}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t p-2">
        <Button variant="ghost" size="sm" aria-label={t.previous} disabled={index <= 0} onClick={() => show(book.chapters[index - 1].id)}>
          <ChevronLeft className="size-4 rtl:rotate-180" />
          <span className="hidden sm:inline">{t.previous}</span>
        </Button>
        <div className="min-w-0 flex-1 space-y-1 text-center">
          <div className="text-muted-foreground text-xs">
            {fill(t.chapter, { n: String(index + 1), total: String(book.chapters.length) })} · <span data-slot="book-progress">{fill(t.progress, { n: String(progress) })}</span>
          </div>
          <div role="progressbar" aria-label={t.reader} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="bg-muted mx-auto h-1 max-w-xs overflow-hidden rounded-full">
            <div className="bg-primary h-full" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <Button variant="ghost" size="sm" aria-label={t.next} disabled={index >= book.chapters.length - 1} onClick={() => show(book.chapters[index + 1].id)}>
          <span className="hidden sm:inline">{t.next}</span>
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
    </section>
  )
}
