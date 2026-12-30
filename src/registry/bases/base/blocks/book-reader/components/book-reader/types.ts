export type BookBlock =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "quote"; text: string; cite?: string }
  | { id: string; type: "list"; items: string[]; ordered?: boolean }
  | { id: string; type: "image"; src: string; alt: string; caption?: string }
  | { id: string; type: "footnote"; text: string; marker?: string }

/** Leave `blocks` out to have the chapter asked for when it is opened. */
export type BookChapter = { id: string; title: string; blocks?: BookBlock[] }

export type Book = {
  id: string
  title: string
  author?: string
  /** Language of the text. It decides the direction of the text. */
  lang: string
  dir?: "ltr" | "rtl"
  chapters: BookChapter[]
}

/** A place that survives a change of text size or screen. */
export type Place = { chapterId: string; blockId: string }

export type Bookmark = Place & { id: string }

/** `start` and `end` count characters of the block's text, or of one list item. */
export type Highlight = Place & { id: string; item?: number; start: number; end: number; note?: string }

export type Answer = { ok: true } | { ok: false; error?: string }
export type Created = { ok: true; id: string } | { ok: false; error?: string }
export type ChapterResult = { ok: true; blocks: BookBlock[] } | { ok: false; error?: string }
export type PositionReport = Place & { bookId: string; progress: number }
export type AddBookmarkRequest = Place & { bookId: string; idempotencyKey: string }
export type AddHighlightRequest = Omit<Highlight, "id"> & { bookId: string; quote: string; idempotencyKey: string }
