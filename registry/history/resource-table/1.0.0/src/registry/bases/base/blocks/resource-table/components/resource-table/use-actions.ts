"use client"

import * as React from "react"

import { newKey, scopeOf } from "./query"
import type {
  ResourceBulkAction,
  ResourceBulkResult,
  ResourceRowAction,
  ResourceTarget,
} from "./types"
import type { Resource } from "./use-resource"

export type Failure = { id: string; label: string; error: string; bulk: boolean }

type Selection = {
  scope: string
  /** Ticked rows and their names, or, with `all`, the unticked ones. */
  rows: ReadonlyMap<string, string>
  all: boolean
}

const none = (scope: string): Selection => ({ scope, rows: new Map(), all: false })

export function useActions<Row>(
  resource: Resource<Row>,
  getRowId: (row: Row) => string,
  getRowLabel: (row: Row) => string,
  failedText: string
) {
  const scope = scopeOf(resource.query)
  const [selection, setSelection] = React.useState(() => none(scope))
  const [asking, setAsking] = React.useState<ResourceBulkAction | null>(null)
  const [askingRow, setAskingRow] = React.useState<{ id: string; action: string } | null>(null)
  const [running, setRunning] = React.useState<ReadonlySet<string>>(new Set())
  const [report, setReport] = React.useState({
    done: 0,
    error: "",
    failures: [] as Failure[],
  })
  const busy = React.useRef(new Set<string>())
  const attempt = React.useRef({ of: "", key: "" })
  const rowKeys = React.useRef(new Map<string, string>())

  // What was ticked under other filters may no longer be in the list.
  if (selection.scope !== scope) {
    setSelection(none(scope))
    setAsking(null)
    setReport({ done: 0, error: "", failures: [] })
  }
  const rows = resource.loading ? [] : (resource.answer?.rows ?? [])
  // The row being asked about is gone: never carry the question to another.
  if (askingRow && !resource.loading && !rows.some((row) => getRowId(row) === askingRow.id)) {
    setAskingRow(null)
  }

  const has = (id: string) => selection.all !== selection.rows.has(id)
  const total = resource.answer?.total
  const count = selection.all ? Math.max(0, (total ?? 0) - selection.rows.size) : selection.rows.size

  function toggle(list: Row[], on: boolean) {
    setSelection((now) => {
      const next = new Map(now.rows)
      for (const row of list) {
        if (on !== now.all) next.set(getRowId(row), getRowLabel(row))
        else next.delete(getRowId(row))
      }
      return { ...now, rows: next }
    })
  }

  function mark(key: string, on: boolean) {
    if (on) busy.current.add(key)
    else busy.current.delete(key)
    setRunning(new Set(busy.current))
  }

  async function runBulk(action: ResourceBulkAction) {
    if (busy.current.size || !count) return
    const picked = selection
    const names = new Map(picked.rows)
    const ids = [...picked.rows.keys()]
    const target: ResourceTarget = picked.all
      ? {
          type: "all",
          search: resource.query.search,
          filters: resource.query.filters,
          except: ids,
          shown: count,
        }
      : { type: "ids", ids }
    const of = JSON.stringify([action.id, target])
    if (attempt.current.of !== of) attempt.current = { of, key: newKey() }
    mark("bulk", true)
    setReport({ done: 0, error: "", failures: [] })
    let result: ResourceBulkResult
    try {
      result = await action.run(target, { idempotencyKey: attempt.current.key })
    } catch {
      result = { ok: false }
    }
    mark("bulk", false)
    if (!result.ok) {
      setReport({ done: 0, error: result.error ?? failedText, failures: [] })
      return
    }
    attempt.current = { of: "", key: "" }
    setAsking(null)
    for (const row of rows) names.set(getRowId(row), getRowLabel(row))
    const failures = (result.failed ?? []).map(({ id, error }) => ({
      id,
      label: names.get(id) ?? id,
      error: error ?? failedText,
      bulk: true,
    }))
    // What failed stays ticked, unless the user has since moved to other filters.
    setSelection((now) =>
      now.scope === picked.scope
        ? { scope: now.scope, all: false, rows: new Map(failures.map((f) => [f.id, f.label])) }
        : now
    )
    setReport({ done: count - failures.length, error: "", failures })
    resource.reload(true)
  }

  async function runRow(action: ResourceRowAction<Row>, row: Row) {
    const id = getRowId(row)
    if (busy.current.has(id) || busy.current.has("bulk")) return false
    mark(id, true)
    setReport((now) => ({ ...now, done: 0, error: "", failures: now.failures.filter((f) => f.id !== id) }))
    let result: Awaited<ReturnType<typeof action.run>>
    try {
      const of = JSON.stringify([action.id, id])
      const idempotencyKey = rowKeys.current.get(of) ?? newKey()
      rowKeys.current.set(of, idempotencyKey)
      result = await action.run(row, { idempotencyKey })
      if (result?.ok !== false) rowKeys.current.delete(of)
    } catch {
      result = { ok: false }
    }
    mark(id, false)
    setAskingRow((now) => (now?.id === id && result?.ok !== false ? null : now))
    if (!result) return true
    if (result.ok) {
      resource.reload(true)
      return true
    }
    const error = result.error ?? failedText
    setReport((now) => ({ ...now, failures: [...now.failures, { id, label: getRowLabel(row), error, bulk: false }] }))
    return false
  }

  return {
    selection,
    count,
    has,
    toggle,
    selectAll: () => setSelection({ scope, rows: new Map(), all: true }),
    clearSelection: () => {
      setSelection(none(scope))
      setAsking(null)
    },
    asking,
    ask: setAsking,
    askingRow,
    askRow: setAskingRow,
    running,
    report,
    runBulk,
    runRow,
  }
}

export type Actions<Row> = ReturnType<typeof useActions<Row>>
