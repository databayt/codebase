"use client"

import * as React from "react"
import { Search as SearchIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Search01Mobile } from "@/registry/bases/base/blocks/search-01/components/search-01-mobile"
import {
  DatesPanel,
  GuestsPanel,
  PlacesPanel,
} from "@/registry/bases/base/blocks/search-01/components/search-01-panels"

export type Segment = "where" | "when" | "who"
export type GuestKind = "adults" | "children" | "infants" | "pets"
export type Guests = Record<GuestKind, number>
export type SearchValue = { place: string | null; range?: DateRange; guests: Guests }

/** `{count}` is replaced; the key is picked by the locale's plural rules. */
type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }

export type SearchDictionary = {
  title: string
  description: string
  formLabel: string
  search: string
  clearAll: string
  close: string
  where: {
    label: string
    placeholder: string
    anywhere: string
    suggestions: string
    empty: string
    places: { id: string; name: string; detail: string }[]
  }
  when: { label: string; placeholder: string }
  who: {
    label: string
    placeholder: string
    increase: string
    decrease: string
    guests: Plural
    infants: Plural
    pets: Plural
    rows: Record<GuestKind, { label: string; hint: string }>
  }
}

const empty: SearchValue = {
  place: null,
  guests: { adults: 0, children: 0, infants: 0, pets: 0 },
}

function summarize(value: SearchValue, dictionary: SearchDictionary, lang: "en" | "ar") {
  const { where, who } = dictionary
  const rules = new Intl.PluralRules(lang)
  const count = (n: number, forms: Plural) =>
    n > 0 ? (forms[rules.select(n)] ?? forms.other).replace("{count}", String(n)) : null
  const { from, to } = value.range ?? {}
  const format = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric" })
  const { adults, children, infants, pets } = value.guests

  return {
    where: where.places.find((place) => place.id === value.place)?.name,
    when: from ? (to ? format.formatRange(from, to) : format.format(from)) : undefined,
    who:
      [count(adults + children, who.guests), count(infants, who.infants), count(pets, who.pets)]
        .filter(Boolean)
        .join(lang === "ar" ? "، " : ", ") || undefined,
  }
}

export type Summary = ReturnType<typeof summarize>

/** Segmented where / when / who search: popovers on desktop, a full-height sheet on phones. */
export function Search({
  dictionary,
  lang,
  className,
  onSearch,
}: {
  dictionary: SearchDictionary
  lang: "en" | "ar"
  className?: string
  onSearch?: (value: SearchValue) => void
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const [value, setValue] = React.useState<SearchValue>(empty)
  const [active, setActive] = React.useState<Segment | null>(null)
  const summary = summarize(value, dictionary, lang)

  const update = (patch: Partial<SearchValue>) => setValue((prev) => ({ ...prev, ...patch }))
  const submit = () => {
    setActive(null)
    onSearch?.(value)
  }

  // The desktop popovers and the phone sheet keep their own open step.
  const panel = (key: Segment, months: 1 | 2, goTo: (step: Segment) => void) => {
    if (key === "where") {
      return (
        <PlacesPanel
          dictionary={dictionary.where}
          value={value.place}
          onSelect={(place) => {
            update({ place })
            goTo("when")
          }}
        />
      )
    }
    if (key === "when") {
      return <DatesPanel lang={lang} months={months} value={value.range} onValueChange={(range) => update({ range })} />
    }
    return <GuestsPanel dictionary={dictionary.who} value={value.guests} onValueChange={(guests) => update({ guests })} />
  }

  const segment = (key: Segment, grow: string) => (
    <Popover
      open={active === key}
      onOpenChange={(open) => setActive((prev) => (open ? key : prev === key ? null : prev))}
    >
      <PopoverTrigger
        className={cn(
          "min-w-0 rounded-full px-6 py-3 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
          active === key ? "bg-card shadow-lg ring-1 ring-border" : "hover:bg-foreground/5",
          grow
        )}
      >
        <span className="block text-xs font-semibold">{dictionary[key].label}</span>
        <span className={cn("block truncate text-sm", !summary[key] && "text-muted-foreground")}>
          {summary[key] ?? dictionary[key].placeholder}
        </span>
      </PopoverTrigger>
      <PopoverContent
        dir={dir}
        aria-label={dictionary[key].label}
        align={key === "where" ? "start" : key === "who" ? "end" : "center"}
        sideOffset={12}
        className={cn(
          "max-w-[calc(100vw-2rem)] rounded-3xl p-6 motion-reduce:animate-none",
          key === "when" ? "w-auto" : "w-96"
        )}
      >
        {panel(key, 2, setActive)}
      </PopoverContent>
    </Popover>
  )

  return (
    <section dir={dir} className={cn("mx-auto w-full max-w-5xl px-4 py-12 md:py-24", className)}>
      <div className="mb-8 text-center md:mb-12">
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-5xl">{dictionary.title}</h1>
        <p className="mt-3 text-balance text-muted-foreground md:text-lg">{dictionary.description}</p>
      </div>

      <div
        role="search"
        aria-label={dictionary.formLabel}
        className={cn(
          "mx-auto hidden max-w-3xl items-center rounded-full border shadow-md md:flex",
          active ? "bg-muted" : "bg-card"
        )}
      >
        {segment("where", "flex-[1.3]")}
        <span aria-hidden="true" className="h-8 w-px bg-border" />
        {segment("when", "flex-1")}
        <span aria-hidden="true" className="h-8 w-px bg-border" />
        {segment("who", "flex-1")}
        <Button type="button" onClick={submit} className="me-2 h-12 rounded-full px-5">
          <SearchIcon />
          {dictionary.search}
        </Button>
      </div>

      <Search01Mobile
        dictionary={dictionary}
        dir={dir}
        summary={summary}
        panel={(key, goTo) => panel(key, 1, goTo)}
        onClear={() => setValue(empty)}
        onSearch={submit}
      />
    </section>
  )
}
