export type Mark =
  | { type: "bold"; from: number; to: number }
  | { type: "italic"; from: number; to: number }
  | { type: "link"; from: number; to: number; href: string }

/** The body is plain data. A list keeps one item on each line of its text. */
export type ArticleBlock =
  | { id: string; type: "heading"; text: string; marks: Mark[] }
  | { id: string; type: "paragraph"; text: string; marks: Mark[] }
  | { id: string; type: "list"; text: string; marks: Mark[] }
  | { id: string; type: "quote"; text: string; marks: Mark[] }
  | { id: string; type: "code"; text: string }
  | { id: string; type: "image"; url: string; alt: string }
  | { id: string; type: "divider" }

export type BlockType = ArticleBlock["type"]

export type ArticleContent = {
  title: string
  slug: string
  summary: string
  cover: { url: string; alt: string } | null
  blocks: ArticleBlock[]
}

export type ArticleStatus = "draft" | "scheduled" | "published"

export type Article = ArticleContent & {
  /** Missing until the first save. */
  id?: string
  /** Grows with every change the server records. */
  version: number
  status: ArticleStatus
  publishAt?: string
}

export type SaveAction = "save" | "publish" | "schedule" | "unpublish"

export type SaveRequest = {
  article: ArticleContent
  id?: string
  version: number
  action: SaveAction
  /** An instant, sent with "schedule". */
  publishAt?: string
  /** Sent while there is no id yet. The same after a lost answer. */
  idempotencyKey?: string
}

export type SaveResult =
  | { ok: true; id: string; version: number; status: ArticleStatus; publishAt?: string }
  /** Saved by somebody else since. Nothing was written. */
  | { ok: false; conflict: true; article: Article }
  | { ok: false; conflict?: false; error?: string }

export type UploadResult = { ok: true; url: string } | { ok: false; error?: string }
