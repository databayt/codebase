"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CircleAlert, CircleCheck, Download, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { toCsv } from "./csv"
import {
  DATA_IMPORT_DICTIONARY,
  type DataImportLang,
  type DataImportStrings,
} from "./dictionary"
import { ImportPreview } from "./import-preview"
import { checkRows } from "./mapping"
import { useDataImport, type UseDataImportOptions } from "./use-data-import"

export type DataImportProps = UseDataImportOptions & {
  /** Defaults to the `[lang]` route param, then English. */
  lang?: DataImportLang
  strings?: Partial<DataImportStrings>
  className?: string
}

// The next step's button can land under the pointer: ignore the second click.
const once = (action: () => void) => (event: React.MouseEvent) => {
  if (event.detail <= 1) action()
}

const FIELD =
  "w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function DataImport({ lang, strings, className, ...options }: DataImportProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...DATA_IMPORT_DICTIONARY[locale], ...strings }
  const { fields } = options
  const state = useDataImport({
    ...options,
    encoding: options.encoding ?? (locale === "ar" ? "windows-1256" : "windows-1252"),
  })
  const { step, source, mapping, problem, run } = state

  const id = React.useId()
  const input = React.useRef<HTMLInputElement>(null)
  const heading = React.useRef<HTMLDivElement>(null)
  const [pasted, setPasted] = React.useState("")

  // Focus follows a change of step, but is never taken on page load.
  const phase = run ? run.status : step
  const shown = React.useRef(phase)
  React.useEffect(() => {
    if (shown.current === phase) return
    shown.current = phase
    heading.current?.focus()
  }, [phase])

  const checked =
    source && step === "preview"
      ? checkRows(source.records, fields, mapping, t.requiredValue)
      : []
  const ready = checked.filter((row) => !row.errors.length).length
  const missing = fields.filter((field) => field.required && !(field.key in mapping))

  const errors = {
    excel: t.errorExcel,
    binary: t.errorBinary,
    size: t.errorSize,
    empty: t.errorEmpty,
    read: t.errorRead,
    quote: t.errorQuote.replace("{n}", String(problem?.code === "quote" && problem.row)),
    rows: t.errorRows.replace("{n}", String(problem?.code === "rows" && problem.max)),
  }

  // Every row that did not get in, as it was in the file, with the reason.
  function leftovers() {
    if (!source || !run) return []
    const reasons = new Map<number, string>()
    for (const row of checkRows(source.records, fields, mapping, t.requiredValue)) {
      if (row.errors.length) {
        reasons.set(row.row, row.errors.map((error) => error.message).join(" "))
      }
    }
    for (const { row, error } of run.failed) reasons.set(row, error ?? t.rejected)
    for (const { row } of run.queue.slice(run.sent)) reasons.set(row, t.notSent)
    return source.records
      .filter(({ row }) => reasons.has(row))
      .map(({ row, cells }) => [
        ...source.headers.map((_, i) => cells[i] ?? ""),
        reasons.get(row)!,
      ])
  }

  function download() {
    const csv = toCsv([[...source!.headers, t.errorColumn], ...leftovers()])
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = t.fileName
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const names = [t.stepFile, t.stepMatch, t.stepPreview, t.stepImport]
  const at = ["file", "match", "preview", "import"].indexOf(step)
  const left = run ? run.queue.length - run.sent : 0
  const missed = run && run.status !== "running" ? run.failed.length + run.skipped + left : 0

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="data-import"
      data-step={step}
      className={cn("flex w-full flex-col gap-4 text-start", className)}
    >
      <ol aria-label={t.steps} className="m-0 flex list-none gap-2 p-0">
        {names.map((name, i) => (
          <li
            key={name}
            aria-current={i === at ? "step" : undefined}
            className="m-0 min-w-0 flex-1"
          >
            <div className={cn("h-1 rounded-full", i <= at ? "bg-primary" : "bg-muted")} />
            <div
              className={cn(
                "mt-1 truncate text-xs",
                i === at ? "font-medium" : "text-muted-foreground"
              )}
            >
              {name}
            </div>
          </li>
        ))}
      </ol>

      <div ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
        {run?.status === "done"
          ? t.done
          : run?.status === "paused"
            ? t.stopped
            : names[at]}
      </div>

      {step === "file" && (
        <>
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const file = event.dataTransfer.files[0]
              if (file) void state.readFile(file)
            }}
            className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center"
          >
            <Button type="button" onClick={() => input.current?.click()}>
              <Upload aria-hidden />
              {t.choose}
            </Button>
            <div className="text-xs text-muted-foreground">{t.fileHint}</div>
            <input
              ref={input}
              type="file"
              hidden
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                if (file) void state.readFile(file)
              }}
            />
          </div>
          <div className="flex flex-col items-start gap-2">
            <label htmlFor={`${id}-paste`} className="text-sm font-medium">
              {t.paste}
            </label>
            <textarea
              id={`${id}-paste`}
              rows={5}
              dir="auto"
              value={pasted}
              placeholder={t.pastePlaceholder}
              onChange={(event) => setPasted(event.target.value)}
              className={cn(FIELD, "py-2 font-mono")}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!pasted.trim()}
              onClick={once(() => state.readText(pasted))}
            >
              {t.read}
            </Button>
          </div>
        </>
      )}

      {problem && step === "file" && (
        <div
          role="alert"
          className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {errors[problem.code]}
        </div>
      )}

      {step === "match" && source && (
        <>
          <div role="status" className="text-sm text-muted-foreground">
            {t.found.replace("{n}", String(source.records.length))} · {t.matchHint}
          </div>
          <div className="flex flex-col gap-3">
            {fields.map((field) => (
              <div key={field.key} className="grid items-center gap-1 sm:grid-cols-2 sm:gap-3">
                <label htmlFor={`${id}-${field.key}`} className="text-sm font-medium">
                  {field.label}
                  {field.required && (
                    <span className="ms-2 text-xs font-normal text-muted-foreground">
                      {t.required}
                    </span>
                  )}
                </label>
                <select
                  id={`${id}-${field.key}`}
                  value={mapping[field.key] ?? -1}
                  onChange={(event) => state.map(field.key, Number(event.target.value))}
                  className={cn(FIELD, "h-9")}
                >
                  <option value={-1}>{t.notInFile}</option>
                  {source.headers.map((header, i) => (
                    <option key={i} value={i}>
                      {header || t.column.replace("{n}", String(i + 1))}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {missing.length > 0 && (
            <div role="alert" className="text-sm text-destructive">
              {t.missing.replace("{fields}", missing.map((f) => f.label).join(", "))}
            </div>
          )}
        </>
      )}

      {step === "preview" && (
        <>
          <ImportPreview fields={fields} rows={checked} strings={t} />
          {!ready && (
            <div role="alert" className="text-sm text-destructive">
              {t.nothing}
            </div>
          )}
        </>
      )}

      {run && (
        <>
          <div
            role="progressbar"
            aria-label={t.stepImport}
            aria-valuemin={0}
            aria-valuemax={run.queue.length}
            aria-valuenow={run.sent}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full bg-primary transition-[width] motion-reduce:transition-none"
              style={{ width: `${(run.sent / run.queue.length) * 100}%` }}
            />
          </div>
          <div role="status" className="text-sm text-muted-foreground">
            {t.progress
              .replace("{done}", String(run.sent))
              .replace("{total}", String(run.queue.length))}
            {run.status === "running" && state.stopping && ` · ${t.stopping}`}
            {run.status === "paused" && ` · ${t.left.replace("{n}", String(left))}`}
          </div>
          {run.status === "paused" && run.broke && (
            <div
              role="alert"
              className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <div>
                {run.unsure ? t.unsure : t.batchFailed}
                {run.error && <div className="mt-1 font-medium">{run.error}</div>}
              </div>
            </div>
          )}
          {run.status !== "running" && (
            <dl className="m-0 grid grid-cols-3 gap-2">
              {[
                [t.imported, run.sent - run.failed.length],
                [t.failed, run.failed.length],
                [t.skipped, run.skipped],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border bg-card p-3">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="m-0 flex items-center gap-1.5 text-2xl font-semibold tabular-nums">
                    {value}
                    {label === t.imported && run.status === "done" && (
                      <CircleCheck className="size-5 text-primary" aria-hidden />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {run.status === "paused" && run.sent > 0 && (
            <div className="text-xs text-muted-foreground">{t.againWarning}</div>
          )}
        </>
      )}

      {step !== "file" && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          {!run && (
            <Button type="button" variant="outline" onClick={once(state.back)}>
              {t.back}
            </Button>
          )}
          {missed > 0 && (
            <Button type="button" variant="outline" onClick={download}>
              <Download aria-hidden />
              {t.download.replace("{n}", String(missed))}
            </Button>
          )}
          <div className="flex-1" />
          {step === "match" && (
            <Button type="button" disabled={missing.length > 0} onClick={once(state.preview)}>
              {t.next}
            </Button>
          )}
          {step === "preview" && (
            <Button
              type="button"
              disabled={!ready}
              onClick={once(() => state.start(t.requiredValue))}
            >
              {t.import.replace("{n}", String(ready))}
            </Button>
          )}
          {run?.status === "running" && (
            <Button
              type="button"
              variant="outline"
              disabled={state.stopping}
              onClick={once(state.stop)}
            >
              {t.stop}
            </Button>
          )}
          {run && run.status !== "running" && (
            <Button
              type="button"
              variant={run.status === "done" ? "default" : "ghost"}
              onClick={once(() => {
                setPasted("")
                state.reset()
              })}
            >
              {t.again}
            </Button>
          )}
          {run?.status === "paused" && (
            <Button type="button" onClick={once(state.resume)}>
              {t.resume}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
