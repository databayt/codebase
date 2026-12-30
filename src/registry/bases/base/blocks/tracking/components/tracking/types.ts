export type TrackingState = "active" | "done" | "cancelled"

/** A status on the way, such as "Collected". `at` is set once it has happened. */
export type TrackingStep = { id: string; name: string; at?: string }

/** A place along the route, in order. */
export type TrackingStop = { id: string; name: string; reachedAt?: string }

export type TrackingItem = {
  id: string
  /** The code its owner knows it by. */
  code: string
  title?: string
  /** Grows with every change the server records. */
  version: number
  state: TrackingState
  steps: TrackingStep[]
  stops: TrackingStop[]
  /** Estimated arrival, as two instants. */
  eta?: { from: string; to: string }
  problem?: { reason: string; at: string }
  /** When the position or status was last reported. */
  updatedAt: string
  /** Only http, https, mailto and tel links are shown. */
  contacts?: { label: string; href: string }[]
  shareUrl?: string
}

export type Snapshot = { item: TrackingItem; serverNow: string }
export type ReadResult = ({ ok: true } & Snapshot) | { ok: false }

export type ReachRequest = { id: string; version: number; stopId: string; idempotencyKey: string }
export type ProblemRequest = { id: string; version: number; reason: string; idempotencyKey: string }

export type ChangeResult =
  | ({ ok: true } & Snapshot)
  /** Changed elsewhere: this is how it is now. */
  | ({ ok: false; conflict: true } & Snapshot)
  | { ok: false; conflict?: false; error?: string }
