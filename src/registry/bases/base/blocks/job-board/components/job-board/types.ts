export type Choice = { id: string; name: string }

export type Question = { id: string; label: string; required?: boolean } & ({ type: "text" } | { type: "long" } | { type: "yesno" } | { type: "choice"; options: string[] })

export type Opening = {
  id: string
  title: string
  organisation?: string
  place?: string
  /** One of the `types` ids. */
  type?: string
  remote?: boolean
  summary?: string
  /** Plain text. Line breaks are kept, markup is shown as written. */
  description: string
  /** Ready to read: format amounts and dates before passing them. */
  facts?: { label: string; value: string }[]
  /** Set when people apply somewhere else. */
  applyUrl?: string
  closed?: boolean
  saved?: boolean
  cvRequired?: boolean
  questions?: Question[]
}

export type Application = {
  id: string
  openingId: string
  title: string
  /** Ready to read, in the reader's language. */
  status: string
  sentAt: string
}
export type Query = { search: string; place: string; type: string; remote: boolean }
export type Page = { openings: Opening[]; next?: string }

export type SearchResult = ({ ok: true } & Page) | { ok: false; error?: string }
export type SaveResult = { ok: true; saved: boolean } | { ok: false; error?: string }

export type UploadRequest = { openingId: string; file: File; onProgress: (fraction: number) => void; signal: AbortSignal }
export type UploadResult = { ok: true; fileId: string } | { ok: false; error?: string }

export type ApplyRequest = {
  openingId: string
  name: string
  email: string
  phone: string
  note: string
  fileId: string | null
  answers: Record<string, string>
  consent: true
  /** The same after a lost answer: a repeat must return what was first recorded. */
  idempotencyKey: string
}

export type ApplyResult =
  | { ok: true; application: Application }
  | { ok: false; reason: "closed" }
  | { ok: false; reason: "already"; application: Application }
  | { ok: false; reason?: undefined; error?: string }
