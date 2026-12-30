/** An article is data, never markup. */
export type ArticleNode =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "note"; text: string }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "link"; href: string; label: string }

export type Article = {
  id: string
  categoryId: string
  title: string
  summary: string
  keywords?: string[]
  body: ArticleNode[]
  /** Ids. Without them, others from the same category are shown. */
  related?: string[]
}

export type Category = { id: string; title: string; description?: string }

export type ContactTopic = { id: string; label: string }

export type Feedback = { articleId: string; helpful: boolean; reason?: string }

export type ContactMessage = {
  /** Same on a retry of the same message. Use it to create once. */
  key: string
  topic: string
  message: string
  email?: string
}

export type Result = { ok: true } | { ok: false; error?: string }
