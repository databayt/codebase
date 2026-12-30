"use client"

import * as React from "react"

import { decodeText, parseCsv } from "./csv"
import {
  autoMatch,
  checkRows,
  type ImportField,
  type ImportRecord,
  type ImportRow,
  type Mapping,
} from "./mapping"

export type ImportBatch = {
  rows: ImportRow[]
  /** The same for every batch of one import, including after Continue. */
  importId: string
  batch: number
}

export type ImportResult =
  | { ok: true; failed?: { row: number; error: string }[] }
  | { ok: false; error?: string }

export type ImportSummary = {
  imported: number
  failed: number
  /** Rows the checks rejected, never sent. */
  skipped: number
}

export type UseDataImportOptions = {
  fields: ImportField[]
  /** `{ ok: false }` must mean that nothing from this batch was saved. */
  importRows: (batch: ImportBatch) => Promise<ImportResult>
  batchSize?: number
  maxRows?: number
  maxBytes?: number
  /** Encoding for files that are not Unicode. */
  encoding?: string
  onDone?: (summary: ImportSummary) => void
}

export type ParseProblem =
  | { code: "excel" | "binary" | "size" | "empty" | "read" }
  | { code: "quote"; row: number }
  | { code: "rows"; max: number }

export type ImportRun = {
  importId: string
  queue: ImportRow[]
  size: number
  /** Rows the server has answered for. Continue starts here. */
  sent: number
  failed: { row: number; error?: string }[]
  skipped: number
  status: "running" | "paused" | "done"
  /** Paused because a batch failed, not because Stop was pressed. */
  broke?: boolean
  error?: string
  /** The last call got no answer, so it may or may not have been saved. */
  unsure?: boolean
}

type Source = { headers: string[]; records: ImportRecord[] }

export function useDataImport(options: UseDataImportOptions) {
  const { fields } = options
  const [source, setSource] = React.useState<Source | null>(null)
  const [mapping, setMapping] = React.useState<Mapping>({})
  const [previewing, setPreviewing] = React.useState(false)
  const [problem, setProblem] = React.useState<ParseProblem | null>(null)
  const [run, setRun] = React.useState<ImportRun | null>(null)
  const [stopping, setStopping] = React.useState(false)

  const current = React.useRef<ImportRun | null>(null)
  const busy = React.useRef(false)
  const stopAsked = React.useRef(false)
  const alive = React.useRef(true)
  const latest = React.useRef(options)

  React.useEffect(() => {
    latest.current = options
  })

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const running = run?.status === "running"

  React.useEffect(() => {
    if (!running) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [running])

  const step = run ? "import" : previewing ? "preview" : source ? "match" : "file"

  function readText(text: string) {
    const { rows, unclosed } = parseCsv(text)
    if (unclosed !== null) return setProblem({ code: "quote", row: unclosed })
    const filled = rows
      .map((cells, i) => ({ row: i + 1, cells }))
      .filter(({ cells }) => cells.some((cell) => cell.trim()))
    const [header, ...records] = filled
    if (!records.length) return setProblem({ code: "empty" })
    const max = latest.current.maxRows ?? 5000
    if (records.length > max) return setProblem({ code: "rows", max })
    const headers = header.cells.map((cell) => cell.trim())
    setProblem(null)
    setSource({ headers, records })
    setMapping(autoMatch(headers, latest.current.fields))
  }

  async function readFile(file: File) {
    if (busy.current) return
    busy.current = true
    setProblem(null)
    try {
      if (file.size > (latest.current.maxBytes ?? 5 * 1024 * 1024)) {
        return setProblem({ code: "size" })
      }
      const bytes = new Uint8Array(await file.arrayBuffer())
      const decoded = decodeText(bytes, latest.current.encoding ?? "windows-1252")
      if ("error" in decoded) return setProblem({ code: decoded.error })
      readText(decoded.text)
    } catch {
      setProblem({ code: "read" })
    } finally {
      busy.current = false
    }
  }

  function commit(next: ImportRun) {
    current.current = next
    setRun(next)
  }

  // One batch at a time. The cursor only moves when the server says yes.
  async function drive() {
    let state = current.current
    if (busy.current || !state || state.status === "done") return
    busy.current = true
    stopAsked.current = false
    setStopping(false)
    state = { ...state, status: "running", error: undefined, broke: false, unsure: false }
    commit(state)

    while (state.sent < state.queue.length) {
      if (stopAsked.current) {
        state = { ...state, status: "paused" }
        break
      }
      const rows = state.queue.slice(state.sent, state.sent + state.size)
      let failed: ImportRun["failed"]
      try {
        const result = await latest.current.importRows({
          rows,
          importId: state.importId,
          batch: state.sent / state.size,
        })
        if (!alive.current) return
        if (!result.ok) {
          state = { ...state, status: "paused", broke: true, error: result.error }
          break
        }
        const asked = new Set(rows.map(({ row }) => row))
        // `delete` also drops a row reported twice or one that was never sent.
        failed = (result.failed ?? []).filter(({ row }) => asked.delete(row))
      } catch {
        if (!alive.current) return
        state = { ...state, status: "paused", broke: true, unsure: true }
        break
      }
      state = { ...state, sent: state.sent + rows.length, failed: [...state.failed, ...failed] }
      commit(state)
    }

    if (state.sent >= state.queue.length) state = { ...state, status: "done" }
    busy.current = false
    commit(state)
    if (state.status === "done") {
      latest.current.onDone?.({
        imported: state.sent - state.failed.length,
        failed: state.failed.length,
        skipped: state.skipped,
      })
    }
  }

  function start(required: string) {
    if (!source || current.current) return
    const checked = checkRows(source.records, fields, mapping, required)
    const queue = checked
      .filter((row) => !row.errors.length)
      .map(({ row, values }) => ({ row, values }))
    if (!queue.length) return
    commit({
      importId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      queue,
      size: Math.max(1, Math.floor(latest.current.batchSize ?? 100)),
      sent: 0,
      failed: [],
      skipped: checked.length - queue.length,
      status: "paused",
    })
    void drive()
  }

  function stop() {
    stopAsked.current = true
    setStopping(true)
  }

  function reset() {
    if (busy.current) return
    current.current = null
    setRun(null)
    setPreviewing(false)
    setSource(null)
    setMapping({})
    setProblem(null)
  }

  return {
    step: step as "file" | "match" | "preview" | "import",
    source,
    mapping,
    problem,
    run,
    stopping,
    readText,
    readFile,
    /** Gives a column to a field, or takes it away with -1. */
    map(key: string, column: number) {
      setMapping((all) => {
        const rest = Object.fromEntries(
          Object.entries(all).filter(([k, v]) => k !== key && v !== column)
        )
        return column < 0 ? rest : { ...rest, [key]: column }
      })
    },
    preview: () => setPreviewing(true),
    back() {
      if (previewing) setPreviewing(false)
      else reset()
    },
    start,
    resume: () => void drive(),
    stop,
    reset,
  }
}
