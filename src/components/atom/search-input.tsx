"use client"

import * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

export interface SearchInputProps {
  value: string
  onValueChange: (value: string) => void
  /** Delay in ms before a keystroke is reported. */
  debounceMs?: number
  placeholder?: string
  /** Accessible name; defaults to the placeholder. */
  label?: string
  clearLabel?: string
  className?: string
}

/** Search field that reports changes after a pause and clears at once. */
export function SearchInput({
  value,
  onValueChange,
  debounceMs = 300,
  placeholder = "Search...",
  label = placeholder,
  clearLabel = "Clear search",
  className,
}: SearchInputProps) {
  const [local, setLocal] = React.useState(value)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const reported = React.useRef(value)

  // Follow outside changes, but not the echo of our own report: that would
  // drop whatever was typed since.
  React.useEffect(() => {
    if (value === reported.current) return
    clearTimeout(timer.current)
    reported.current = value
    setLocal(value)
  }, [value])

  React.useEffect(() => () => clearTimeout(timer.current), [])

  const report = (next: string) => {
    reported.current = next
    onValueChange(next)
  }

  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={local}
        onChange={(event) => {
          const next = event.target.value
          setLocal(next)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => report(next), debounceMs)
        }}
        className="[&::-webkit-search-cancel-button]:appearance-none"
      />
      {local && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={clearLabel}
            onClick={() => {
              clearTimeout(timer.current)
              setLocal("")
              report("")
            }}
          >
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
