"use client"

import * as React from "react"
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SearchInput } from "@/components/atom/search-input"
import { Theme01Preview } from "@/registry/bases/base/blocks/theme-01/components/theme-01-preview"
import {
  theme01Presets,
  type Theme01Mode,
  type Theme01PresetId,
} from "@/registry/bases/base/blocks/theme-01/theme-01-presets"

type ModeChoice = Theme01Mode | "system"

const modes = [
  { value: "light", icon: SunIcon },
  { value: "dark", icon: MoonIcon },
  { value: "system", icon: MonitorIcon },
] as const

export type Theme01Dictionary = {
  title: string
  description: string
  modeLabel: string
  modes: Record<ModeChoice, string>
  searchLabel: string
  clearLabel: string
  empty: string
  presetsLabel: string
  presets: Record<Theme01PresetId, string>
  preview: {
    label: string
    badges: [string, string, string]
    title: string
    description: string
    fieldLabel: string
    primary: string
    secondary: string
    outline: string
    note: string
  }
}

const query = "(prefers-color-scheme: dark)"

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

/** Theme gallery: mode switch, searchable presets and a scoped live preview. */
export function Theme01({
  dictionary,
  lang,
  onSelect,
  onModeChange,
  className,
}: {
  dictionary: Theme01Dictionary
  lang: "en" | "ar"
  onSelect?: (id: Theme01PresetId) => void
  onModeChange?: (mode: ModeChoice) => void
  className?: string
}) {
  const [mode, setMode] = React.useState<ModeChoice>("system")
  const [selected, setSelected] = React.useState(theme01Presets[0].id)
  const [search, setSearch] = React.useState("")
  const systemDark = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
  const resolved = mode === "system" ? (systemDark ? "dark" : "light") : mode
  const needle = search.trim().toLocaleLowerCase(lang)
  const visible = theme01Presets.filter((preset) =>
    dictionary.presets[preset.id].toLocaleLowerCase(lang).includes(needle)
  )
  const active =
    theme01Presets.find((preset) => preset.id === selected) ?? theme01Presets[0]

  return (
    <section
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("mx-auto w-full max-w-6xl px-4 py-10 md:py-16", className)}
    >
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="font-heading text-3xl font-bold">
            {dictionary.title}
          </h2>
          <p className="text-muted-foreground">{dictionary.description}</p>
        </div>
        <ToggleGroup
          aria-label={dictionary.modeLabel}
          variant="outline"
          spacing={1}
          value={[mode]}
          onValueChange={(value) => {
            const next = value[0] as ModeChoice | undefined
            if (!next) return
            setMode(next)
            onModeChange?.(next)
          }}
        >
          {modes.map(({ value, icon: Icon }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="h-11 gap-2 px-3 aria-pressed:bg-muted"
            >
              <Icon aria-hidden="true" />
              {dictionary.modes[value]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <SearchInput
            value={search}
            onValueChange={setSearch}
            debounceMs={0}
            placeholder={dictionary.searchLabel}
            clearLabel={dictionary.clearLabel}
            className="h-11"
          />
          <div
            role="group"
            aria-label={dictionary.presetsLabel}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2"
          >
            {visible.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={preset.id === selected}
                onClick={() => {
                  setSelected(preset.id)
                  onSelect?.(preset.id)
                }}
                className="flex min-h-12 min-w-0 cursor-pointer items-center gap-3 rounded-lg border px-3 text-start outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground"
              >
                <span aria-hidden="true" className="flex shrink-0 gap-1">
                  {["--primary", "--accent", "--foreground"].map((token) => (
                    <span
                      key={token}
                      className="size-4 rounded-sm border"
                      style={{ backgroundColor: preset[resolved][token] }}
                    />
                  ))}
                </span>
                <span className="truncate text-sm font-medium">
                  {dictionary.presets[preset.id]}
                </span>
              </button>
            ))}
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {visible.length === 0 && dictionary.empty}
          </p>
        </div>
        <div className="order-first min-w-0 lg:sticky lg:top-4 lg:order-none">
          <Theme01Preview
            copy={dictionary.preview}
            tokens={active[resolved]}
            mode={resolved}
          />
        </div>
      </div>
    </section>
  )
}
