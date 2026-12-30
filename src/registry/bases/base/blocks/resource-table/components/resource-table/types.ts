import type * as React from "react"

export type ResourceColumn<Row> = {
  id: string
  header: string
  cell: (row: Row) => React.ReactNode
  sortable?: boolean
  /** Choices offered as a filter; `filters[id]` holds the chosen value. */
  filter?: { value: string; label: string }[]
  /** Also shown on the cards of a narrow screen. */
  phone?: boolean
  /** Cannot be hidden. */
  fixed?: boolean
}

export type ResourceSort = { id: string; direction: "asc" | "desc" }

export type ResourceQuery = {
  search: string
  filters: Record<string, string>
  sort: ResourceSort | null
  /** Counted from 1. */
  page: number
  pageSize: number
  /** Only used with `paging="cursor"`: null on the first page. */
  cursor: string | null
}

export type ResourceLoadResult<Row> =
  | { ok: true; rows: Row[]; total?: number; nextCursor?: string | null }
  | { ok: false; error?: string }

export type ResourceActionResult = { ok: true } | { ok: false; error?: string }

export type ResourceTarget =
  | { type: "ids"; ids: string[] }
  | {
      type: "all"
      search: string
      filters: Record<string, string>
      /** Rows unticked after choosing all. */
      except: string[]
      /** The count the user was shown when confirming. */
      shown: number
    }

export type ResourceBulkResult =
  | { ok: true; failed?: { id: string; error?: string }[] }
  | { ok: false; error?: string }

export type ResourceBulkAction = {
  id: string
  label: string
  destructive?: boolean
  run: (
    target: ResourceTarget,
    options: { idempotencyKey: string }
  ) => Promise<ResourceBulkResult>
}

export type ResourceRowAction<Row> = {
  id: string
  label: string
  destructive?: boolean
  /** Ask before running. */
  confirm?: boolean
  hidden?: (row: Row) => boolean
  /**
   * Answer with a result to have the page reloaded, or with nothing. The key is
   * the same when a failed run on this row is tried again.
   */
  run: (
    row: Row,
    options: { idempotencyKey: string }
  ) => void | Promise<ResourceActionResult | void>
}
