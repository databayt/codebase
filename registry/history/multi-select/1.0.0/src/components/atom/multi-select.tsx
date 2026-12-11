"use client"

import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Command, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"

export type MultiSelectOption = {
  value: string
  label: string
}

export interface MultiSelectProps {
  options: MultiSelectOption[]
  /** Currently selected options (controlled). */
  value: MultiSelectOption[]
  onValueChange: (value: MultiSelectOption[]) => void
  placeholder?: string
  emptyMessage?: string
  /** Badges shown before collapsing the rest into a "+N" counter. */
  maxVisible?: number
  disabled?: boolean
  className?: string
}

/** Multi-select combobox: type to filter, pick many, badges with remove buttons. */
export function MultiSelect({
  options,
  value,
  onValueChange,
  placeholder = "Select options...",
  emptyMessage = "No results.",
  maxVisible = 2,
  disabled,
  className,
}: MultiSelectProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  const selectedValues = React.useMemo(() => new Set(value.map((v) => v.value)), [value])
  const selectable = options.filter((o) => !selectedValues.has(o.value))
  const visible = value.slice(Math.max(0, value.length - maxVisible))
  const hidden = value.length - visible.length

  const remove = (option: MultiSelectOption) =>
    onValueChange(value.filter((v) => v.value !== option.value))

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === "Backspace" || e.key === "Delete") && query === "") {
      onValueChange(value.slice(0, -1))
    }
    if (e.key === "Escape") inputRef.current?.blur()
  }

  return (
    <Command
      onKeyDown={handleKeyDown}
      className={cn("relative size-auto overflow-visible bg-transparent p-0", className)}
    >
      <div
        className={cn(
          "flex min-h-9 items-center gap-1 rounded-md border border-input px-3 py-1.5 text-sm transition-colors focus-within:ring-1 focus-within:ring-ring",
          disabled && "pointer-events-none opacity-50"
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {hidden > 0 && (
          <Badge variant="secondary" className="shrink-0 rounded-full px-1.5 text-xs">
            +{hidden}
          </Badge>
        )}
        {visible.map((option) => (
          <Badge key={option.value} variant="secondary" className="max-w-28 shrink-0 gap-1 text-xs">
            <span className="truncate">{option.label}</span>
            <button
              type="button"
              aria-label={`Remove ${option.label}`}
              className="rounded-full outline-none focus-visible:ring-1 focus-visible:ring-ring"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => remove(option)}
            >
              <XIcon className="size-3 text-muted-foreground hover:text-foreground" />
            </button>
          </Badge>
        ))}
        <CommandPrimitive.Input
          ref={inputRef}
          value={query}
          onValueChange={setQuery}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          disabled={disabled}
          placeholder={value.length > 0 ? "" : placeholder}
          className="min-w-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 rounded-md border bg-popover text-popover-foreground shadow-md">
          <CommandList className="max-h-52">
            {selectable.length === 0 ? (
              <div className="py-4 text-center text-sm text-muted-foreground">{emptyMessage}</div>
            ) : (
              <CommandGroup>
                {selectable.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.label}
                    onMouseDown={(e) => e.preventDefault()}
                    onSelect={() => {
                      setQuery("")
                      onValueChange([...value, option])
                    }}
                  >
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </div>
      )}
    </Command>
  )
}
