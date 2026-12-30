"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { SlidersHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { plural, STAY_DICTIONARY, type StayLang, type StayStrings } from "./dictionary"
import { Filters } from "./filters"
import { filterCount, nightsBetween, SORTS, WITHOUT_FILTERS } from "./query"
import { SearchBar } from "./search-bar"
import { StayCard } from "./stay-card"
import type { Choice, Stay, StayQuery, StaySort } from "./types"
import { useStaySearch, type UseStaySearchOptions } from "./use-stay-search"

export type StayMapProps = {
  stays: Stay[]
  activeId: string | null
  onActive: (id: string | null) => void
}

export type StaySearchProps = UseStaySearchOptions & {
  /** ISO 4217 code of every price. */
  currency: string
  types?: Choice[]
  amenities?: Choice[]
  maxGuests?: number
  /** Decides which day is today. Defaults to the reader's zone. */
  timeZone?: string
  onSelect?: (stay: Stay, query: StayQuery) => void
  /** Draw your own map beside the list. */
  renderMap?: (props: StayMapProps) => React.ReactNode
  /** Defaults to the `[lang]` route param, then English. */
  lang?: StayLang
  strings?: Partial<StayStrings>
  className?: string
}

export function StaySearch(props: StaySearchProps) {
  const { currency, types = [], amenities = [], maxGuests = 16, timeZone } = props
  const params = useParams<{ lang?: string }>()
  const lang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...STAY_DICTIONARY[lang], ...props.strings }
  const search = useStaySearch(props)
  const { query, change, results } = search
  const { status, stays, total, cursor, more, added } = results

  const [open, setOpen] = React.useState(false)
  const [activeId, setActive] = React.useState<string | null>(null)
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  /** A control that is about to disappear asks for the focus to be moved. */
  const moveFocus = React.useRef<"heading" | "more" | null>(null)
  const count = filterCount(query)
  const nights = nightsBetween(query.checkIn, query.checkOut)

  React.useEffect(() => {
    const want = moveFocus.current
    if (!want) return
    if (want === "heading") {
      moveFocus.current = null
      heading.current?.focus()
    } else if (more === "idle" && added !== null) {
      moveFocus.current = null
      // Only when the button has gone and nothing else has taken the focus.
      if (!cursor && document.activeElement === document.body) {
        const next = root.current?.querySelectorAll<HTMLElement>("article [data-title]")[added]
        ;(next ?? heading.current)?.focus()
      }
    } else if (more === "error") moveFocus.current = null
  })

  const clear = () => {
    moveFocus.current = "heading"
    change(WITHOUT_FILTERS)
  }

  const map = props.renderMap

  return (
    <div
      ref={root}
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-slot="stay-search"
      className={cn("mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 text-start text-foreground", props.className)}
    >
      <SearchBar
        query={query}
        t={t}
        timeZone={timeZone}
        maxGuests={maxGuests}
        onSearch={(patch) => {
          // The same search again asks the server again.
          if (!change(patch)) search.retry()
        }}
      />

      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        <div className="shrink-0 md:w-56">
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full md:hidden"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal aria-hidden />
            {t.filters}
            {count > 0 && <bdi data-count className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{count}</bdi>}
          </Button>
          <div id={id} className={cn("mt-3 md:mt-0 md:block", !open && "hidden")}>
            <div className="mb-3 hidden items-center gap-2 font-semibold md:flex">
              {t.filters}
              {count > 0 && <bdi data-count className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{count}</bdi>}
            </div>
            <Filters
              query={query}
              t={t}
              currency={currency}
              types={types}
              amenities={amenities}
              onChange={change}
              onClear={clear}
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              ref={heading}
              tabIndex={-1}
              className="m-0 rounded-sm text-lg font-bold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {status === "ready" ? plural(t.found, total, lang) : t.results}
            </h2>
            <label className="flex items-center gap-2 text-sm">
              {t.sort}
              <select
                name="sort"
                value={query.sort}
                onChange={(e) => change({ sort: e.target.value as StaySort })}
                className="h-10 rounded-md border border-input bg-background px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {t.sorts[sort]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div role="status" className="sr-only">
            {status === "loading"
              ? t.searching
              : more === "loading"
                ? t.loadingMore
                : status === "ready"
                  ? plural(t.found, total, lang)
                  : ""}
          </div>

          {search.saveProblem && (
            <div role="alert" className="mb-3 rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
              <bdi className="font-medium">
                {stays.find((s) => s.id === search.saveProblem?.id)?.title}
              </bdi>{" "}
              {search.saveProblem.message || t.saveFailed}
            </div>
          )}

          {status === "loading" && (
            <div aria-hidden data-skeleton className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((n) => (
                <div key={n} className="h-72 rounded-xl bg-muted motion-safe:animate-pulse" />
              ))}
            </div>
          )}
          {status === "error" && (
            <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
              <div className="px-4">{results.error || t.failed}</div>
              <Button
                type="button"
                variant="outline"
                className="h-11 px-5"
                onClick={() => {
                  moveFocus.current = "heading"
                  search.retry()
                }}
              >
                {t.retry}
              </Button>
            </div>
          )}
          {status === "ready" && !stays.length && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-12 text-center">
              <div className="font-semibold">{t.none}</div>
              <div className="text-sm text-muted-foreground">{t.noneHint}</div>
              {count > 0 && (
                <Button type="button" variant="outline" className="mt-2 h-11 px-5" onClick={clear}>
                  {t.clear}
                </Button>
              )}
            </div>
          )}

          {stays.length > 0 && (
            <div className={cn("flex flex-col gap-4", map && "xl:flex-row xl:items-start")}>
              <div
                className={cn(
                  "grid min-w-0 flex-1 gap-4 sm:grid-cols-2",
                  map ? "2xl:grid-cols-3" : "lg:grid-cols-3"
                )}
              >
                {stays.map((stay) => (
                  <StayCard
                    key={stay.id}
                    stay={stay}
                    t={t}
                    lang={lang}
                    currency={currency}
                    nights={nights}
                    active={activeId === stay.id}
                    onActive={setActive}
                    saved={search.isSaved(stay.id)}
                    onSave={props.onSave && (() => void search.toggle(stay.id))}
                    onSelect={props.onSelect && (() => props.onSelect?.(stay, query))}
                  />
                ))}
              </div>
              {map && (
                <aside aria-label={t.map} className="min-w-0 xl:sticky xl:top-4 xl:w-80 xl:shrink-0">
                  {map({ stays, activeId, onActive: setActive })}
                </aside>
              )}
            </div>
          )}

          {status === "ready" && cursor && (
            <div className="mt-4 flex flex-col items-center gap-2">
              {more === "error" && (
                <div role="alert" className="text-sm text-destructive">
                  {results.moreError || t.moreFailed}
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                className="h-11 px-6"
                data-more
                aria-disabled={more === "loading"}
                onClick={() => {
                  moveFocus.current = "more"
                  void search.loadMore()
                }}
              >
                {more === "loading" ? t.loadingMore : more === "error" ? t.retry : t.more}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
