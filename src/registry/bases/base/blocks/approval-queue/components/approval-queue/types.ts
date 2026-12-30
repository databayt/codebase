export type ApprovalStatus = "pending" | "approved" | "rejected" | "returned"
export type Decision = "approve" | "reject" | "return"
export type Person = { id: string; name: string }

export type ApprovalKind = {
  id: string
  name: string
  /** Decisions that need a written reason. Defaults to reject and return. */
  reasonFor?: Decision[]
}

export type ApprovalRequest = {
  id: string
  /** Grows with every change the server records. */
  version: number
  kind: string
  title: string
  requester: Person
  submittedAt: string
  status: ApprovalStatus
  /** Ready to read: format amounts and dates before passing them. */
  facts?: { label: string; value: string }[]
  attachments?: { name: string; url: string }[]
  history?: { id: string; by: string; action: string; at: string; note?: string }[]
  /** Who still has to decide after this step. */
  steps?: { id: string; by: string }[]
  decision?: { outcome: Exclude<ApprovalStatus, "pending">; by: string; at: string; reason?: string }
  /** False when this person may see the request but not decide it. */
  canDecide?: boolean
}

export type DecisionRequest = {
  id: string
  version: number
  decision: Decision
  reason: string
  /** The same after a lost answer: a repeat must return what was first recorded. */
  idempotencyKey: string
}

export type DecisionResult =
  | { ok: true; request: ApprovalRequest }
  /** Somebody else decided or changed it first. */
  | { ok: false; conflict: true; request: ApprovalRequest }
  | { ok: false; conflict?: false; error?: string }
