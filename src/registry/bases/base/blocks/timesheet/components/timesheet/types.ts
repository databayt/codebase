export type SaveRequest = { weekStart: string; version: number; entries: TimesheetEntry[]; idempotencyKey: string }
/** Something hours can be logged against: a project, and perhaps a task inside it. */
export type TimesheetTask = { id: string; project: string; task?: string }

/** Whole minutes on one task on one day. */
export type TimesheetEntry = { taskId: string; day: string; minutes: number; note?: string }

export type Sheet = {
  /** First day of the week, YYYY-MM-DD. */
  weekStart: string
  /** Grows with every change the server records. */
  version: number
  status: "draft" | "submitted" | "returned" | "approved"
  /** Why it came back. */
  reason?: string
  entries: TimesheetEntry[]
}

/** A running timer. The app keeps it, so it survives a reload and a change of device. */
export type Timer = { taskId: string; startedAt: string }

export type SubmitRequest = { weekStart: string; version: number; idempotencyKey: string }
export type StartRequest = { taskId: string; idempotencyKey: string }
export type StopRequest = { taskId: string; startedAt: string; idempotencyKey: string }

export type Refusal =
  /** Changed elsewhere: `sheet` is how it is now. */
  { ok: false; conflict: true; sheet: Sheet } | { ok: false; conflict?: false; error?: string }
export type SheetResult = { ok: true; sheet: Sheet } | Refusal
export type StartResult = { ok: true; timer: Timer } | { ok: false; error?: string }
