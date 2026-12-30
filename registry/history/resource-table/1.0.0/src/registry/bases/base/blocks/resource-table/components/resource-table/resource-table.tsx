"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

import {
  RESOURCE_TABLE_DICTIONARY,
  type ResourceTableLang,
  type ResourceTableStrings,
} from "./dictionary"
import { fill } from "./query"
import { ResourceRows } from "./resource-rows"
import { ResourceToolbar } from "./resource-toolbar"
import type { ResourceBulkAction, ResourceColumn, ResourceRowAction } from "./types"
import { useActions } from "./use-actions"
import { useResource, type ResourceOptions } from "./use-resource"

export type ResourceTableProps<Row> = Partial<
  Pick<
    ResourceOptions<Row>,
    "paging" | "query" | "defaultQuery" | "onQueryChange" | "refreshKey" | "searchDelay" | "pageSize"
  >
> & {
  /** Names the table for screen readers. */
  label: string
  columns: ResourceColumn<Row>[]
  load: ResourceOptions<Row>["load"]
  getRowId: (row: Row) => string
  /** A short name for a row, used by its checkbox and actions. */
  getRowLabel: (row: Row) => string
  rowActions?: ResourceRowAction<Row>[]
  bulkActions?: ResourceBulkAction[]
  /** Offer "select all N results". Your bulk actions must then handle `type: "all"`. */
  selectAll?: boolean
  pageSizes?: number[]
  defaultHidden?: string[]
  onHiddenChange?: (hidden: string[]) => void
  /** Shown when there are no records at all. */
  empty?: React.ReactNode
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ResourceTableLang
  strings?: Partial<ResourceTableStrings>
  className?: string
}

export function ResourceTable<Row>({
  label,
  columns,
  load,
  getRowId,
  getRowLabel,
  rowActions = [],
  bulkActions = [],
  selectAll = false,
  paging = "page",
  query,
  defaultQuery,
  onQueryChange,
  refreshKey,
  searchDelay = 300,
  pageSize = 10,
  pageSizes,
  defaultHidden = [],
  onHiddenChange,
  empty,
  lang,
  strings,
  className,
}: ResourceTableProps<Row>) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...RESOURCE_TABLE_DICTIONARY[locale], ...strings }
  const resource = useResource<Row>({
    load,
    paging,
    query,
    defaultQuery,
    onQueryChange,
    pageSize,
    refreshKey,
    searchDelay,
  })
  const actions = useActions(resource, getRowId, getRowLabel, t.failed)
  const [hidden, setHidden] = React.useState(defaultHidden)
  const search = React.useRef<HTMLInputElement>(null)
  const bulkBar = React.useRef<HTMLDivElement>(null)

  const { answer, loading } = resource
  const rows = answer?.rows ?? []
  const total = paging === "page" ? answer?.total : undefined
  const filtered = !!resource.query.search || Object.keys(resource.query.filters).length > 0
  const working = actions.running.has("bulk")
  // A row action on its way may be changing one of the ticked rows.
  const held = actions.running.size > 0 || loading
  const selectable = bulkActions.length > 0
  const pageTicked = rows.length > 0 && rows.every((row) => actions.has(getRowId(row)))
  const { done, error } = actions.report
  const failures = actions.report.failures.filter((failure) => failure.bulk)

  function cancelBulk() {
    const id = actions.asking?.id
    actions.ask(null)
    requestAnimationFrame(() =>
      [...(bulkBar.current?.querySelectorAll<HTMLElement>("[data-bulk]") ?? [])]
        .find((el) => el.dataset.bulk === id)
        ?.focus()
    )
  }

  async function confirmBulk(action: ResourceBulkAction) {
    await actions.runBulk(action)
    requestAnimationFrame(() => {
      // The bar may be gone with the question in it.
      if (document.activeElement === document.body) search.current?.focus()
    })
  }

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="resource-table"
      className={cn("@container flex w-full flex-col gap-3 text-start", className)}
    >
      <ResourceToolbar
        t={t}
        columns={columns}
        resource={resource}
        hidden={hidden}
        onHiddenChange={(next) => {
          setHidden(next)
          onHiddenChange?.(next)
        }}
        searchRef={search}
      />

      {selectable && actions.count > 0 && (
        <div ref={bulkBar} data-bulk-bar className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/50 p-2 text-sm">
          <div role="status" className="font-medium">
            {fill(t.selected, { count: actions.count })}
          </div>
          {selectAll && !actions.selection.all && pageTicked && !!total && total > actions.count && (
            <Button type="button" variant="link" onClick={actions.selectAll}>
              {fill(t.selectAll, { count: total })}
            </Button>
          )}
          <Button type="button" variant="ghost" disabled={working} onClick={actions.clearSelection}>
            {t.clearSelection}
          </Button>
          <div className="ms-auto flex flex-wrap gap-2">
            {bulkActions.map((action) => (
              <Button
                key={action.id}
                type="button"
                data-bulk={action.id}
                variant={action.destructive ? "destructive" : "outline"}
                disabled={held}
                onClick={() => actions.ask(action)}
              >
                {action.label}
              </Button>
            ))}
          </div>
          {actions.asking && (
            <div
              role="group"
              data-ask
              onKeyDown={(event) => event.key === "Escape" && !working && cancelBulk()}
              className="flex w-full flex-wrap items-center justify-end gap-2 border-t pt-2"
            >
              <div className="me-auto">
                {fill(t.confirmBulk, { action: actions.asking.label, count: actions.count })}
              </div>
              <Button key={actions.asking.id} type="button" variant="outline" autoFocus disabled={working} onClick={cancelBulk}>
                {t.cancel}
              </Button>
              <Button
                type="button"
                variant={actions.asking.destructive ? "destructive" : "default"}
                aria-disabled={held}
                onClick={() => !held && void confirmBulk(actions.asking!)}
              >
                {working ? t.working : t.confirm}
              </Button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="text-sm text-destructive">
          {error}
        </div>
      )}
      <div role="status" className="text-sm empty:hidden">
        {done > 0 ? fill(t.done, { count: done }) : ""}
      </div>
      {failures.length > 0 && (
        <div role="alert" data-failures className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          <div>{fill(t.someFailed, { count: failures.length })}</div>
          {failures.slice(0, 20).map((failure) => (
            <div key={failure.id}>
              <bdi>{failure.label}</bdi>: {failure.error}
            </div>
          ))}
        </div>
      )}

      <div role="status" className="sr-only">
        {loading ? t.loading : total !== undefined ? fill(t.results, { count: total }) : ""}
      </div>

      {!answer || (loading && answer.failed) ? (
        <div data-state="loading" aria-hidden className="flex flex-col gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
          ))}
        </div>
      ) : answer.failed ? (
        <div data-state="error" className="flex flex-col items-center gap-3 rounded-lg border p-8 text-center text-sm">
          <div role="alert">{answer.error ?? t.loadFailed}</div>
          <Button type="button" variant="outline" onClick={() => resource.reload()}>
            {t.retry}
          </Button>
        </div>
      ) : !rows.length ? (
        <div data-state="empty" className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {filtered ? (
            <>
              {t.noMatch}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resource.clear()
                  search.current?.focus()
                }}
              >
                {t.clear}
              </Button>
            </>
          ) : (
            (empty ?? t.empty)
          )}
        </div>
      ) : (
        <div aria-busy={loading} className={cn("transition-opacity motion-reduce:transition-none", loading && "opacity-60")}>
          <ResourceRows
            t={t}
            label={label}
            columns={columns.filter((column) => column.fixed || !hidden.includes(column.id))}
            rows={rows}
            getRowId={getRowId}
            getRowLabel={getRowLabel}
            rowActions={rowActions}
            selectable={selectable}
            resource={resource}
            actions={actions}
            onLost={() => search.current?.focus()}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div className="me-auto text-muted-foreground">
          {total !== undefined
            ? `${fill(t.pageOf, { page: resource.query.page, pages: Math.max(1, Math.ceil(total / resource.query.pageSize)) })} · ${fill(t.results, { count: total })}`
            : fill(t.page, { page: resource.query.page })}
        </div>
        {pageSizes && (
          <NativeSelect
            aria-label={t.perPage}
            value={String(resource.query.pageSize)}
            onChange={(event) => resource.change({ pageSize: Number(event.target.value) })}
          >
            {pageSizes.map((size) => (
              <NativeSelectOption key={size} value={String(size)}>
                {size}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        <Button type="button" variant="outline" disabled={loading || resource.query.page <= 1} onClick={resource.previous}>
          {t.previous}
        </Button>
        <Button type="button" variant="outline" disabled={!resource.hasNext} onClick={resource.next}>
          {t.next}
        </Button>
      </div>
    </div>
  )
}
