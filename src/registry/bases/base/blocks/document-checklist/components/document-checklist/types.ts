export type Requirement = {
  id: string
  name: string
  hint?: string
  /** Counts towards progress. Defaults to true. */
  required?: boolean
  needsExpiry?: boolean
  /** The owner may say it does not apply, with a reason. */
  canSkip?: boolean
  /** File extensions without the dot. */
  fileTypes?: string[]
  maxBytes?: number
}

export type DocumentRecord = {
  requirementId: string
  /** Grows with every change the server records. */
  version: number
  file?: { name: string; size?: number; url?: string }
  /** YYYY-MM-DD, the last day the document is valid. */
  expiresOn?: string
  review?: "pending" | "accepted" | "refused"
  /** Why it was refused. */
  reason?: string
  /** Set when the owner said it does not apply. */
  skipped?: { reason: string }
}

export type Status = "missing" | "sent" | "accepted" | "refused" | "expiring" | "expired" | "skipped"

type Write = {
  subjectId: string
  requirementId: string
  /** The version on screen, 0 when nothing is recorded yet. */
  version: number
  /** The same after a lost answer: a repeat must return what was first recorded. */
  idempotencyKey: string
}

export type UploadRequest = Write & {
  file: File
  expiresOn?: string
  onProgress: (fraction: number) => void
  signal: AbortSignal
}

/** `reason: null` takes back "does not apply". */
export type SkipRequest = Write & { reason: string | null }

export type ReviewRequest = Write & { verdict: "accept" | "refuse"; reason: string }

export type WriteResult =
  | { ok: true; record: DocumentRecord }
  /** Somebody else changed it first. */
  | { ok: false; conflict: true; record: DocumentRecord }
  | { ok: false; conflict?: false; error?: string }
