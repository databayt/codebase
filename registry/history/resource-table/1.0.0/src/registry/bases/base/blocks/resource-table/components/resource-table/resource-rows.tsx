"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { ResourceTableStrings } from "./dictionary"
import { fill } from "./query"
import type { ResourceColumn, ResourceRowAction } from "./types"
import type { Actions } from "./use-actions"
import type { Resource } from "./use-resource"

type Props<Row> = {
  t: ResourceTableStrings
  label: string
  columns: ResourceColumn<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  getRowLabel: (row: Row) => string
  rowActions: ResourceRowAction<Row>[]
  selectable: boolean
  resource: Resource<Row>
  actions: Actions<Row>
  /** Where the focus goes when what held it is gone. */
  onLost: () => void
}

const box = "size-5 accent-primary align-middle"

/** One table: rows turn into cards when the block is narrow. */
export function ResourceRows<Row>({
  t,
  label,
  columns,
  rows,
  getRowId,
  getRowLabel,
  rowActions,
  selectable,
  resource,
  actions,
  onLost,
}: Props<Row>) {
  const table = React.useRef<HTMLTableElement>(null)
  const { sort } = resource.query
  const ticked = rows.filter((row) => actions.has(getRowId(row))).length
  const span = columns.length + Number(selectable) + Number(rowActions.length > 0)
  const all = (input: HTMLInputElement | null) => {
    if (input) input.indeterminate = ticked > 0 && ticked < rows.length
  }
  const selectPage = (
    <input
      ref={all}
      type="checkbox"
      className={box}
      disabled={resource.loading}
      aria-label={t.selectPage}
      checked={rows.length > 0 && ticked === rows.length}
      onChange={(event) => actions.toggle(rows, event.target.checked)}
    />
  )
  const cell = "p-0 @2xl:px-3 @2xl:py-2 @2xl:align-middle"

  function refocus(id: string, action: string) {
    requestAnimationFrame(() => {
      const button = [...(table.current?.querySelectorAll<HTMLElement>("[data-action]") ?? [])].find(
        (el) => el.dataset.action === action && el.dataset.row === id
      )
      if (button) button.focus()
      else onLost()
    })
  }

  function cancel(id: string, action: string) {
    actions.askRow(null)
    refocus(id, action)
  }

  async function confirm(action: ResourceRowAction<Row>, row: Row) {
    if (await actions.runRow(action, row)) refocus(getRowId(row), action.id)
  }

  return (
    <div className="@2xl:overflow-x-auto @2xl:rounded-lg @2xl:border">
      {selectable && (
        <label className="mb-2 flex min-h-10 items-center gap-2 text-sm @2xl:hidden">
          {selectPage}
          {t.selectPage}
        </label>
      )}
      <table ref={table} role="table" aria-label={label} className="block w-full border-collapse text-sm @2xl:table">
        <thead role="rowgroup" className="hidden @2xl:table-header-group">
          <tr role="row" className="border-b text-muted-foreground">
            {selectable && (
              <th role="columnheader" className="w-10 px-3 text-start">
                {selectPage}
              </th>
            )}
            {columns.map((column) => {
              const by = sort?.id === column.id ? sort.direction : null
              const Icon = by === "asc" ? ArrowUp : by === "desc" ? ArrowDown : ArrowUpDown
              return (
                <th
                  key={column.id}
                  role="columnheader"
                  scope="col"
                  data-column={column.id}
                  aria-sort={by ? (by === "asc" ? "ascending" : "descending") : undefined}
                  className="px-3 py-2 text-start font-medium whitespace-nowrap"
                >
                  {column.sortable ? (
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={fill(t.sortBy, { name: column.header })}
                      className="-mx-2.5"
                      onClick={() =>
                        resource.change({
                          sort:
                            by === "desc" ? null : { id: column.id, direction: by ? "desc" : "asc" },
                        })
                      }
                    >
                      {column.header}
                      <Icon aria-hidden />
                    </Button>
                  ) : (
                    column.header
                  )}
                </th>
              )
            })}
            {rowActions.length > 0 && (
              <th role="columnheader" scope="col" className="px-3 py-2 text-end font-medium">
                {t.actions}
              </th>
            )}
          </tr>
        </thead>
        <tbody role="rowgroup" className="flex flex-col gap-2 @2xl:table-row-group">
          {rows.map((row) => {
            const id = getRowId(row)
            const name = getRowLabel(row)
            // A bulk action may be changing this very row.
            const working = actions.running.has(id) || actions.running.has("bulk")
            const failure = actions.report.failures.find((f) => f.id === id)
            const asked = rowActions.find(
              (a) => actions.askingRow?.id === id && a.id === actions.askingRow.action
            )
            return (
              <React.Fragment key={id}>
                <tr
                  role="row"
                  data-row={id}
                  aria-busy={working || undefined}
                  className={cn(
                    "relative flex flex-col gap-1 rounded-lg border p-3 @2xl:table-row @2xl:rounded-none @2xl:border-0 @2xl:border-b @2xl:p-0 @2xl:last:border-b-0",
                    selectable && "ps-11 @2xl:ps-0",
                    selectable && actions.has(id) && "bg-muted/50"
                  )}
                >
                  {selectable && (
                    <td role="cell" className={cn(cell, "absolute start-3 top-3 @2xl:static")}>
                      <input
                        type="checkbox"
                        className={box}
                        disabled={resource.loading}
                        aria-label={fill(t.select, { name })}
                        checked={actions.has(id)}
                        onChange={(event) => actions.toggle([row], event.target.checked)}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      role="cell"
                      data-column={column.id}
                      className={cn(cell, "min-w-0 break-words", column.phone ? "block" : "hidden", "@2xl:table-cell")}
                    >
                      <span className="text-muted-foreground @2xl:hidden">{column.header}: </span>
                      <div className="inline [unicode-bidi:isolate]">{column.cell(row)}</div>
                    </td>
                  ))}
                  {rowActions.length > 0 && (
                    <td role="cell" className={cn(cell, "text-end @2xl:whitespace-nowrap")}>
                      <div className="flex flex-wrap justify-end gap-1">
                        {rowActions
                          .filter((action) => !action.hidden?.(row))
                          .map((action) => (
                            <Button
                              key={action.id}
                              type="button"
                              variant="ghost"
                              data-action={action.id}
                              data-row={id}
                              aria-label={fill(t.rowAction, { action: action.label, name })}
                              aria-disabled={working}
                              className={cn("h-9", action.destructive && "text-destructive")}
                              onClick={() => {
                                if (working) return
                                if (action.confirm) actions.askRow({ id, action: action.id })
                                else void actions.runRow(action, row)
                              }}
                            >
                              {action.label}
                            </Button>
                          ))}
                      </div>
                    </td>
                  )}
                </tr>
                {(asked || failure) && (
                  <tr role="row" className="block @2xl:table-row">
                    <td role="cell" colSpan={span} className="block p-0 @2xl:table-cell @2xl:px-3 @2xl:py-2">
                      {asked && (
                        <div
                          role="group"
                          data-ask
                          onKeyDown={(event) => event.key === "Escape" && cancel(id, asked.id)}
                          className="flex flex-wrap items-center justify-end gap-2 rounded-md bg-muted p-2"
                        >
                          <div className="me-auto">{fill(t.confirmRow, { action: asked.label, name })}</div>
                          <Button type="button" variant="outline" autoFocus className="h-9" onClick={() => cancel(id, asked.id)}>
                            {t.cancel}
                          </Button>
                          <Button
                            type="button"
                            variant={asked.destructive ? "destructive" : "default"}
                            aria-disabled={working}
                            className="h-9"
                            onClick={() => !working && void confirm(asked, row)}
                          >
                            {working ? t.working : t.confirm}
                          </Button>
                        </div>
                      )}
                      {failure && (
                        <div role={failure.bulk ? undefined : "alert"} className="text-destructive">
                          {failure.error}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
