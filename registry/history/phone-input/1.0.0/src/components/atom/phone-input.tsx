"use client"

import * as React from "react"
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js"
import { CheckIcon, GlobeIcon } from "lucide-react"
import { CircleFlag } from "react-circle-flags"

import { cn } from "@/lib/utils"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export type PhoneInputLabels = {
  selectCountry: string
  search: string
  empty: string
}

const defaultLabels: PhoneInputLabels = {
  selectCountry: "Select country",
  search: "Search country...",
  empty: "No country found.",
}

export interface PhoneInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "size"> {
  /** International number, e.g. "+249912345678". */
  value: string
  onValueChange: (value: string) => void
  onCountryChange?: (country: CountryCode | undefined) => void
  defaultCountry?: CountryCode
  /** BCP 47 locale for the country names. */
  locale?: string
  labels?: Partial<PhoneInputLabels>
}

const normalize = (raw: string) => {
  const digits = raw.trim().replace(/^00/, "+").replace(/[^\d+]/g, "")
  if (!digits) return ""
  return `+${digits.replace(/\+/g, "")}`
}

function detect(value: string, picked?: CountryCode): CountryCode | undefined {
  if (!value) return picked
  const typed = new AsYouType()
  typed.input(value)
  const country = typed.getCountry()
  if (country) return country
  // Shared codes (+1, +7) stay ambiguous until more digits; keep the picked country.
  return picked && typed.getCallingCode() === getCountryCallingCode(picked) ? picked : undefined
}

/** International phone field with a searchable country picker; the flag follows the number. */
export function PhoneInput({
  value,
  onValueChange,
  onCountryChange,
  defaultCountry,
  locale = "en",
  labels,
  disabled,
  placeholder = "+1 555 000 0000",
  className,
  ...props
}: PhoneInputProps) {
  const [open, setOpen] = React.useState(false)
  const [picked, setPicked] = React.useState(defaultCountry)
  const t = { ...defaultLabels, ...labels }
  const country = detect(value, picked)

  const options = React.useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" })
    return getCountries()
      .map((code) => ({ code, name: names.of(code) ?? code, calling: getCountryCallingCode(code) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale))
  }, [locale])

  const change = (next: string, nextPicked = picked) => {
    onValueChange(next)
    const nextCountry = detect(next, nextPicked)
    if (nextCountry !== country) onCountryChange?.(nextCountry)
  }

  return (
    <InputGroup dir="ltr" className={className}>
      <InputGroupAddon>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<InputGroupButton size="icon-xs" disabled={disabled} aria-label={t.selectCountry} />}
          >
            {country ? <CircleFlag countryCode={country.toLowerCase()} alt="" className="size-4" /> : <GlobeIcon />}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-0">
            <Command>
              <CommandInput placeholder={t.search} />
              <CommandList>
                <CommandEmpty>{t.empty}</CommandEmpty>
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={option.code}
                      value={`${option.name} ${option.code} +${option.calling}`}
                      onSelect={() => {
                        setPicked(option.code)
                        change(`+${option.calling}`, option.code)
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
                      <span dir="ltr" className="ms-auto text-xs text-muted-foreground tabular-nums">
                        +{option.calling}
                      </span>
                      <CheckIcon className={cn("size-4", option.code !== country && "invisible")} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
      <InputGroupInput
        type="tel"
        autoComplete="tel"
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        onChange={(event) => change(normalize(event.target.value))}
        {...props}
      />
    </InputGroup>
  )
}
