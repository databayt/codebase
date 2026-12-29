"use client"

import * as React from "react"
import { Search as SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type {
  SearchDictionary,
  Segment,
  Summary,
} from "@/registry/bases/base/blocks/search-01/components/search-01"

const segments: Segment[] = ["where", "when", "who"]

export function Search01Mobile({
  dictionary,
  dir,
  summary,
  panel,
  onClear,
  onSearch,
}: {
  dictionary: SearchDictionary
  dir: "ltr" | "rtl"
  summary: Summary
  panel: (key: Segment, goTo: (step: Segment) => void) => React.ReactNode
  onClear: () => void
  onSearch: () => void
}) {
  const [open, setOpen] = React.useState(false)
  const [current, setCurrent] = React.useState<Segment>("where")

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setCurrent("where")
      }}
    >
      <SheetTrigger className="flex w-full items-center gap-3 rounded-full border bg-card px-5 py-3 text-start shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden">
        <SearchIcon className="size-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {summary.where ?? dictionary.where.anywhere}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {[summary.when ?? dictionary.when.placeholder, summary.who ?? dictionary.who.placeholder].join(" · ")}
          </span>
        </span>
      </SheetTrigger>

      <SheetContent
        side="bottom"
        dir={dir}
        showCloseButton={false}
        className="gap-0 bg-muted data-[side=bottom]:h-dvh motion-reduce:transition-none"
      >
        <div className="flex items-center justify-between p-4">
          <SheetTitle className="text-base font-semibold">{dictionary.formLabel}</SheetTitle>
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            aria-label={dictionary.close}
            onClick={() => setOpen(false)}
            className="rounded-full"
          >
            <XIcon />
          </Button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3">
          {segments.map((key) =>
            current === key ? (
              <section key={key} className="rounded-3xl bg-card p-4 shadow-md">
                <h2 className="mb-4 text-xl font-semibold">{dictionary[key].label}</h2>
                {panel(key, setCurrent)}
              </section>
            ) : (
              <button
                key={key}
                type="button"
                aria-expanded={false}
                onClick={() => setCurrent(key)}
                className="flex items-center justify-between gap-4 rounded-2xl bg-card p-4 text-sm shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="text-muted-foreground">{dictionary[key].label}</span>
                <span className="truncate font-medium">{summary[key] ?? dictionary[key].placeholder}</span>
              </button>
            )
          )}
        </div>

        <div className="flex items-center justify-between border-t bg-card p-4">
          <Button type="button" variant="link" onClick={() => {
              onClear()
              setCurrent("where")
            }} className="px-0 text-foreground underline">
            {dictionary.clearAll}
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={() => {
              setOpen(false)
              onSearch()
            }}
            className="h-12 px-6"
          >
            <SearchIcon />
            {dictionary.search}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
