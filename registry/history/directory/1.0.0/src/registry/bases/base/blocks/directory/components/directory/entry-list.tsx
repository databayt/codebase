"use client"

import * as React from "react"
import { Plus, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

import type { DirectoryStrings } from "./dictionary"
import { groupByLetter, matches } from "./logic"
import type { DirectoryEntry, DirectoryKind } from "./types"

type Props = {
  t: DirectoryStrings
  lang: string
  entries: DirectoryEntry[]
  kinds: DirectoryKind[]
  openId: string | null
  onOpen: (id: string) => void
  onAdd?: () => void
  searchRef: React.Ref<HTMLInputElement>
  className?: string
}

export function EntryList({ t, lang, entries, kinds, openId, onOpen, onAdd, searchRef, className }: Props) {
  const [query, setQuery] = React.useState("")
  const [kind, setKind] = React.useState("")
  const [tag, setTag] = React.useState("")
  const tags = [...new Set(entries.flatMap((entry) => entry.tags))].sort((a, b) => a.localeCompare(b, lang))
  // The last record with the chosen tag has gone: stop filtering by it.
  if (tag && !tags.includes(tag)) setTag("")
  const found = entries.filter(
    (entry) =>
      (!kind || entry.kind === kind) && (!tag || entry.tags.includes(tag)) && matches(entry, query)
  )

  function step(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-entry]")]
    const at = rows.indexOf(document.activeElement as HTMLElement)
    if (at < 0) return
    event.preventDefault()
    rows[at + (event.key === "ArrowDown" ? 1 : -1)]?.focus()
  }

  return (
    <div data-pane="list" className={cn("min-w-0 flex-col gap-2", className)}>
      <div role="search" className="relative">
        <Search aria-hidden className="pointer-events-none absolute start-3 top-3 size-4 text-muted-foreground" />
        <Input
          ref={searchRef}
          type="search"
          dir="auto"
          aria-label={t.search}
          placeholder={t.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-10 ps-9"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <NativeSelect aria-label={t.kindFilter} value={kind} onChange={(e) => setKind(e.target.value)}>
          <NativeSelectOption value="">{t.allKinds}</NativeSelectOption>
          {kinds.map((k) => (
            <NativeSelectOption key={k.id} value={k.id}>
              {k.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {tags.length > 0 && (
          <NativeSelect aria-label={t.tagFilter} value={tag} onChange={(e) => setTag(e.target.value)}>
            <NativeSelectOption value="">{t.allTags}</NativeSelectOption>
            {tags.map((name) => (
              <NativeSelectOption key={name} value={name}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        )}
        {onAdd && (
          <Button type="button" data-add className="ms-auto" onClick={onAdd}>
            <Plus aria-hidden />
            {t.add}
          </Button>
        )}
      </div>
      <div role="status" className="sr-only">
        {query.trim() || kind || tag ? t.found.replace("{count}", String(found.length)) : ""}
      </div>

      {!found.length ? (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {entries.length ? t.none : t.empty}
        </div>
      ) : (
        <div onKeyDown={step} className="max-h-[32rem] overflow-y-auto rounded-lg border">
          {groupByLetter(found, lang).map(([letter, group]) => (
            <div key={letter} role="group" aria-label={letter} data-letter={letter}>
              <div aria-hidden className="sticky top-0 border-b bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                {letter}
              </div>
              {group.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  data-entry={entry.id}
                  aria-current={openId === entry.id || undefined}
                  onClick={() => onOpen(entry.id)}
                  className="flex min-h-12 w-full flex-col items-start justify-center border-b px-3 py-1.5 text-start outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-current:bg-accent aria-current:text-accent-foreground"
                >
                  <bdi className="max-w-full truncate text-sm font-medium">{entry.name}</bdi>
                  <bdi className="max-w-full truncate text-xs text-muted-foreground">
                    {entry.organisation || kinds.find((k) => k.id === entry.kind)?.label}
                  </bdi>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
