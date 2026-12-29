"use client"

import * as React from "react"
import { ArrowUpDownIcon, SlidersHorizontalIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { EmptyState } from "@/components/atom/empty-state"
import {
  Product02Card,
  type Product02Item,
} from "@/registry/bases/base/blocks/product-02/components/product-02-card"
import { Product02Filters } from "@/registry/bases/base/blocks/product-02/components/product-02-filters"

export type Product02Sort = "featured" | "newest" | "price-asc" | "price-desc"

export type Product02Group = {
  id: string
  label: string
  /** An option with `min` or `max` matches by price; otherwise by the item's tags. */
  options: { id: string; label: string; min?: number; max?: number }[]
}

export type Product02Selected = Record<string, string[]>

export type Product02Dictionary = {
  title: string
  results: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
  filtersLabel: string
  showFilters: string
  hideFilters: string
  closeFilters: string
  apply: string
  clear: string
  sortLabel: string
  sorts: Record<Product02Sort, string>
  currency: string
  compareAtLabel: string
  groups: Product02Group[]
  items: Product02Item[]
  empty: { title: string; description: string }
}

function matches(item: Product02Item, group: Product02Group, chosen: string[]) {
  if (!chosen.length) return true
  return group.options
    .filter((option) => chosen.includes(option.id))
    .some((option) =>
      option.min !== undefined || option.max !== undefined
        ? item.price >= (option.min ?? 0) && item.price < (option.max ?? Infinity)
        : item.tags[group.id]?.includes(option.id)
    )
}

/** Product listing: filter rail or sheet, sort menu and a filtered card grid. */
export function Product02({
  dictionary,
  lang,
  className,
  onChange,
}: {
  dictionary: Product02Dictionary
  lang: "en" | "ar"
  className?: string
  onChange?: (state: { filters: Product02Selected; sort: Product02Sort }) => void
}) {
  const id = React.useId()
  const dir = lang === "ar" ? "rtl" : "ltr"
  const [filters, setFilters] = React.useState<Product02Selected>({})
  const [sort, setSort] = React.useState<Product02Sort>("featured")
  const [rail, setRail] = React.useState(true)

  const items = React.useMemo(() => {
    const found = dictionary.items.filter((item) =>
      dictionary.groups.every((group) => matches(item, group, filters[group.id] ?? []))
    )
    if (sort === "newest") found.sort((a, b) => b.added - a.added)
    if (sort === "price-asc") found.sort((a, b) => a.price - b.price)
    if (sort === "price-desc") found.sort((a, b) => b.price - a.price)
    return found
  }, [dictionary, filters, sort])

  const active = Object.values(filters).reduce((n, list) => n + list.length, 0)
  const number = new Intl.NumberFormat(lang)
  const form = new Intl.PluralRules(lang).select(items.length)
  const results = (dictionary.results[form] ?? dictionary.results.other).replace(
    "{count}",
    number.format(items.length)
  )

  const changeFilters = (next: Product02Selected) => {
    setFilters(next)
    onChange?.({ filters: next, sort })
  }

  const panel = (
    <Product02Filters
      groups={dictionary.groups}
      selected={filters}
      onSelectedChange={changeFilters}
    />
  )

  const clear = active > 0 && (
    <Button variant="ghost" onClick={() => changeFilters({})}>
      {dictionary.clear}
    </Button>
  )

  return (
    <section dir={dir} className={cn("mx-auto w-full max-w-7xl px-4 pb-16", className)}>
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-background py-4">
        <div>
          <h1 className="text-2xl font-semibold">{dictionary.title}</h1>
          <p role="status" className="text-sm text-muted-foreground">
            {results}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            className="hidden h-10 lg:inline-flex"
            aria-expanded={rail}
            aria-controls={id}
            onClick={() => setRail(!rail)}
          >
            <SlidersHorizontalIcon aria-hidden="true" />
            {rail ? dictionary.hideFilters : dictionary.showFilters}
          </Button>

          <Sheet>
            <SheetTrigger render={<Button variant="outline" className="h-11 lg:hidden" />}>
              <SlidersHorizontalIcon aria-hidden="true" />
              {dictionary.filtersLabel}
              {active > 0 && <span>({number.format(active)})</span>}
            </SheetTrigger>
            <SheetContent
              dir={dir}
              side={lang === "ar" ? "right" : "left"}
              showCloseButton={false}
              className="w-[85%] gap-0 sm:max-w-sm"
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b px-4">
                <SheetTitle className="text-base font-semibold">
                  {dictionary.filtersLabel}
                </SheetTitle>
                <SheetClose render={<Button variant="ghost" size="icon" className="size-11" />}>
                  <XIcon aria-hidden="true" />
                  <span className="sr-only">{dictionary.closeFilters}</span>
                </SheetClose>
              </div>
              <div className="flex-1 overflow-y-auto px-4">{panel}</div>
              <div className="flex gap-2 border-t p-4">
                <SheetClose render={<Button className="h-11 flex-1" />}>
                  {dictionary.apply} ({number.format(items.length)})
                </SheetClose>
                {clear}
              </div>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" className="h-11 lg:h-10" />}>
              <ArrowUpDownIcon aria-hidden="true" />
              <span className="sr-only">{dictionary.sortLabel}: </span>
              {dictionary.sorts[sort]}
            </DropdownMenuTrigger>
            <DropdownMenuContent dir={dir} align="end" className="w-52">
              <DropdownMenuRadioGroup
                value={sort}
                onValueChange={(value) => {
                  setSort(value as Product02Sort)
                  onChange?.({ filters, sort: value as Product02Sort })
                }}
              >
                {Object.entries(dictionary.sorts).map(([value, label]) => (
                  <DropdownMenuRadioItem key={value} value={value} closeOnClick className="py-2">
                    {label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex items-start gap-8 border-t pt-4">
        <aside
          id={id}
          aria-label={dictionary.filtersLabel}
          className={cn("hidden w-56 shrink-0", rail && "lg:block")}
        >
          {panel}
          {clear}
        </aside>

        <div className="min-w-0 flex-1">
          {items.length ? (
            <ul
              className={cn(
                "grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 lg:gap-x-4",
                !rail && "lg:grid-cols-4"
              )}
            >
              {items.map((item) => (
                <li key={item.id}>
                  <Product02Card
                    item={item}
                    lang={lang}
                    currency={dictionary.currency}
                    compareAtLabel={dictionary.compareAtLabel}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={dictionary.empty.title}
              description={dictionary.empty.description}
              action={
                <Button variant="outline" onClick={() => changeFilters({})}>
                  {dictionary.clear}
                </Button>
              }
            />
          )}
        </div>
      </div>
    </section>
  )
}
