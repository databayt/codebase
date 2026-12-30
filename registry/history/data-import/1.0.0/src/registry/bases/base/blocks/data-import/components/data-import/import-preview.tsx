"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import type { DataImportStrings } from "./dictionary"
import type { CheckedRow, ImportField } from "./mapping"

const LIMIT = 50

export function ImportPreview({
  fields,
  rows,
  strings: t,
}: {
  fields: ImportField[]
  rows: CheckedRow[]
  strings: DataImportStrings
}) {
  const [onlyBad, setOnlyBad] = React.useState(false)
  const bad = rows.filter((row) => row.errors.length)
  const list = onlyBad && bad.length ? bad : rows
  const shown = list.slice(0, LIMIT)
  const cell = "border-b px-3 py-2 text-start align-top"

  return (
    <div className="flex flex-col gap-3">
      <div role="status" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">
          {t.ready.replace("{n}", String(rows.length - bad.length))}
        </span>
        {bad.length > 0 && (
          <span className="text-destructive">{t.bad.replace("{n}", String(bad.length))}</span>
        )}
      </div>
      {bad.length > 0 && (
        <label className="flex min-h-9 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={onlyBad}
            onChange={(event) => setOnlyBad(event.target.checked)}
            className="size-4 accent-primary"
          />
          {t.onlyBad}
        </label>
      )}
      <div
        role="region"
        aria-label={t.table}
        tabIndex={0}
        className="max-h-96 overflow-auto rounded-lg border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <table className="w-full border-collapse text-sm">
          <thead className="bg-muted">
            <tr>
              <th scope="col" className={cell}>
                {t.row}
              </th>
              {fields.map((field) => (
                <th key={field.key} scope="col" className={cn(cell, "whitespace-nowrap")}>
                  {field.label}
                </th>
              ))}
              <th scope="col" className={cn(cell, "min-w-48")}>
                {t.problems}
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.row} className={cn(row.errors.length > 0 && "bg-destructive/5")}>
                <td className={cn(cell, "text-muted-foreground tabular-nums")}>{row.row}</td>
                {fields.map((field) => (
                  <td
                    key={field.key}
                    className={cn(
                      cell,
                      row.errors.some((error) => error.key === field.key) && "text-destructive"
                    )}
                  >
                    <div className="max-w-48 truncate">
                      <bdi>{row.values[field.key]}</bdi>
                    </div>
                  </td>
                ))}
                <td className={cn(cell, "text-destructive")}>
                  {row.errors.map((error) => (
                    <div key={error.key}>{error.message}</div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length > shown.length && (
        <div className="text-xs text-muted-foreground">
          {t.shown
            .replace("{shown}", String(shown.length))
            .replace("{total}", String(list.length))}
        </div>
      )}
    </div>
  )
}
