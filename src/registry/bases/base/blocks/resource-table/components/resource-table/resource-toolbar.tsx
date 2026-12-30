"use client"

import { Columns3, Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

import type { ResourceTableStrings } from "./dictionary"
import { fill } from "./query"
import type { ResourceColumn } from "./types"
import type { Resource } from "./use-resource"

type Props<Row> = {
  t: ResourceTableStrings
  columns: ResourceColumn<Row>[]
  resource: Resource<Row>
  hidden: string[]
  onHiddenChange: (hidden: string[]) => void
  searchRef: React.Ref<HTMLInputElement>
}

export function ResourceToolbar<Row>({ t, columns, resource, hidden, onHiddenChange, searchRef }: Props<Row>) {
  const { query } = resource
  const sorts = columns
    .filter((column) => column.sortable)
    .flatMap((column) =>
      (["asc", "desc"] as const).map((direction) => ({
        value: `${direction}:${column.id}`,
        label: fill(direction === "asc" ? t.ascending : t.descending, { name: column.header }),
      }))
    )

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="search" className="relative min-w-0 flex-1 basis-56">
        <Search aria-hidden className="pointer-events-none absolute start-3 top-3 size-4 text-muted-foreground" />
        <Input
          ref={searchRef}
          type="search"
          dir="auto"
          aria-label={t.search}
          placeholder={t.search}
          value={resource.text}
          maxLength={200}
          onChange={(event) => resource.type(event.target.value)}
          className="h-10 ps-9"
        />
      </div>
      {columns.map(
        (column) =>
          column.filter && (
            <NativeSelect
              key={column.id}
              aria-label={column.header}
              value={query.filters[column.id] ?? ""}
              onChange={(event) =>
                resource.change({ filters: { ...query.filters, [column.id]: event.target.value } })
              }
            >
              <NativeSelectOption value="">{fill(t.all, { name: column.header })}</NativeSelectOption>
              {column.filter.map((choice) => (
                <NativeSelectOption key={choice.value} value={choice.value}>
                  {choice.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )
      )}
      {sorts.length > 0 && (
        <NativeSelect
          aria-label={t.sort}
          className="@2xl:hidden"
          value={query.sort ? `${query.sort.direction}:${query.sort.id}` : ""}
          onChange={(event) => {
            const [direction, ...id] = event.target.value.split(":")
            resource.change({
              sort: id.length
                ? { id: id.join(":"), direction: direction === "desc" ? "desc" : "asc" }
                : null,
            })
          }}
        >
          <NativeSelectOption value="">{t.unsorted}</NativeSelectOption>
          {sorts.map((sort) => (
            <NativeSelectOption key={sort.value} value={sort.value}>
              {sort.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
      <details
        data-columns
        className="relative hidden @2xl:block"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return
          event.currentTarget.open = false
          event.currentTarget.querySelector("summary")?.focus()
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
        }}
      >
        <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Columns3 aria-hidden className="size-4" />
          {t.columns}
        </summary>
        <div className="absolute end-0 z-10 mt-1 flex min-w-44 flex-col rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {columns
            .filter((column) => !column.fixed)
            .map((column) => (
              <label key={column.id} tabIndex={-1} className="flex min-h-9 items-center gap-2 px-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={!hidden.includes(column.id)}
                  onChange={(event) =>
                    onHiddenChange(
                      event.target.checked
                        ? hidden.filter((id) => id !== column.id)
                        : [...hidden, column.id]
                    )
                  }
                />
                {column.header}
              </label>
            ))}
        </div>
      </details>
    </div>
  )
}
