"use client"

import * as React from "react"
import { lookup } from "country-data-list"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"
import { CircleFlag } from "react-circle-flags"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export interface CountryDropdownProps {
  /** ISO 3166-1 alpha-2 code, e.g. "SD". */
  value?: string
  onValueChange?: (code: string) => void
  /** BCP 47 locale for the country names. */
  locale?: string
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  disabled?: boolean
  className?: string
}

const countries: { alpha2: string; name: string }[] = lookup.countries({ status: "assigned" })

/** Searchable country select with flags; matches the localized and the English name. */
export function CountryDropdown({
  value,
  onValueChange,
  locale = "en",
  placeholder = "Select country",
  searchPlaceholder = "Search country...",
  emptyMessage = "No country found.",
  disabled,
  className,
}: CountryDropdownProps) {
  const [open, setOpen] = React.useState(false)

  const options = React.useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" })
    return countries
      .map(({ alpha2, name }) => ({ code: alpha2, english: name, name: names.of(alpha2) ?? name }))
      .sort((a, b) => a.name.localeCompare(b.name, locale))
  }, [locale])
  const selected = options.find((option) => option.code === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        render={
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn("w-full justify-between font-normal", !selected && "text-muted-foreground", className)}
          />
        }
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            <CircleFlag countryCode={selected.code.toLowerCase()} alt="" className="size-4 shrink-0" />
            <span className="truncate">{selected.name}</span>
          </span>
        ) : (
          placeholder
        )}
        <ChevronsUpDownIcon className="opacity-50" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--anchor-width) min-w-60 p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.code}
                  value={`${option.name} ${option.english} ${option.code}`}
                  onSelect={() => {
                    onValueChange?.(option.code)
                    setOpen(false)
                  }}
                >
                  <CircleFlag
                    countryCode={option.code.toLowerCase()}
                    alt=""
                    loading="lazy"
                    className="size-4 shrink-0"
                  />
                  <span className="truncate">{option.name}</span>
                  <CheckIcon className={cn("ms-auto size-4", option.code !== value && "invisible")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
