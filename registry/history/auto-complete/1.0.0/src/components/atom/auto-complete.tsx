"use client"

import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { AnimatePresence, motion } from "framer-motion"
import { Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Command, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"

export type AutoCompleteOption = {
  value: string
  label: string
}

export interface AutoCompleteProps {
  options: AutoCompleteOption[]
  value?: AutoCompleteOption
  onValueChange?: (value: AutoCompleteOption) => void
  placeholder?: string
  emptyMessage?: string
  isLoading?: boolean
  disabled?: boolean
  /** Open the list as soon as the input mounts (used by stepped flows). */
  autoFocus?: boolean
  maxDropdownHeight?: number
  className?: string
}

/** Text input with an animated, filterable suggestion list. */
export function AutoComplete({
  options,
  value,
  onValueChange,
  placeholder,
  emptyMessage = "No results.",
  isLoading = false,
  disabled,
  autoFocus,
  maxDropdownHeight = 200,
  className,
}: AutoCompleteProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState(value?.label ?? "")

  React.useEffect(() => {
    setQuery(value?.label ?? "")
  }, [value])

  React.useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  const select = (option: AutoCompleteOption) => {
    setQuery(option.label)
    setOpen(false)
    onValueChange?.(option)
    inputRef.current?.blur()
  }

  return (
    <Command shouldFilter className={cn("relative size-auto overflow-visible bg-transparent p-0", className)}>
      <div className="flex h-9 items-center gap-2 rounded-md border border-input px-3 text-sm transition-colors focus-within:ring-1 focus-within:ring-ring">
        <CommandPrimitive.Input
          ref={inputRef}
          value={query}
          onValueChange={isLoading ? undefined : setQuery}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false)
            setQuery(value?.label ?? "")
          }}
          disabled={disabled}
          placeholder={placeholder}
          className="w-full bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        />
        {isLoading && <Loader2Icon className="size-4 animate-spin text-muted-foreground" />}
      </div>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-full z-50 mt-1 origin-top rounded-md border bg-popover py-1 text-popover-foreground shadow-md"
          >
            <CommandList style={{ maxHeight: maxDropdownHeight }}>
              {options.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</div>
              ) : (
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      onMouseDown={(e) => e.preventDefault()}
                      onSelect={() => select(option)}
                    >
                      {option.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </motion.div>
        )}
      </AnimatePresence>
    </Command>
  )
}
