"use client"

import * as React from "react"

import type { Place } from "./types"

export const SIZES = [15, 17, 19, 22, 26]
export const LINES = [1.5, 1.8, 2.2]
export const THEMES = ["auto", "light", "sepia", "dark"] as const
export const WIDTHS = ["narrow", "wide"] as const

export type Settings = {
  size: number
  line: number
  theme: (typeof THEMES)[number]
  width: (typeof WIDTHS)[number]
}

type Stored = Settings & { places: Map<string, Place> }

const CHANGED = "book-reader-saved"
const KEEP = 100

/** Device storage can hold anything: take only what has the right shape. */
export function readStored(raw: string | null): Stored {
  const out: Stored = { size: 1, line: 1, theme: "auto", width: "narrow", places: new Map() }
  try {
    const data = JSON.parse(raw ?? "")
    if (data?.v !== 1) return out
    if (SIZES[data.size] !== undefined) out.size = data.size
    if (LINES[data.line] !== undefined) out.line = data.line
    if (THEMES.includes(data.theme)) out.theme = data.theme
    if (WIDTHS.includes(data.width)) out.width = data.width
    // Pairs, not an object: an object would sort ids made of digits ahead of the rest.
    for (const [book, chapterId, blockId] of data.places) {
      if ([book, chapterId, blockId].every((v) => typeof v === "string")) out.places.set(book, { chapterId, blockId })
    }
  } catch {
    // Nothing stored, or not ours.
  }
  return out
}

function subscribe(changed: () => void) {
  window.addEventListener(CHANGED, changed)
  window.addEventListener("storage", changed)
  return () => {
    window.removeEventListener(CHANGED, changed)
    window.removeEventListener("storage", changed)
  }
}

function readRaw(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** When storage is off, settings still work until the page closes. */
const memory = new Map<string, string>()
const current = (key: string) => memory.get(key) ?? readRaw(key)

export function useStored(key: string) {
  const raw = React.useSyncExternalStore(subscribe, () => current(key), () => null)
  const stored = React.useMemo(() => readStored(raw), [raw])
  const change = React.useCallback(
    (update: (data: Stored) => void) => {
      const data = readStored(current(key))
      update(data)
      const places = [...data.places].slice(-KEEP).map(([book, p]) => [book, p.chapterId, p.blockId])
      const next = JSON.stringify({ v: 1, ...data, places })
      try {
        window.localStorage.setItem(key, next)
        memory.delete(key)
      } catch {
        memory.set(key, next)
      }
      window.dispatchEvent(new Event(CHANGED))
    },
    [key]
  )
  return [stored, change] as const
}

const PAPER = {
  light: ["oklch(0.99 0 0)", "oklch(0.18 0 0)", "oklch(0.95 0 0)", "oklch(0.45 0 0)", "oklch(0.9 0 0)"],
  sepia: ["oklch(0.95 0.03 85)", "oklch(0.3 0.04 60)", "oklch(0.91 0.04 85)", "oklch(0.46 0.04 60)", "oklch(0.85 0.04 80)"],
  dark: ["oklch(0.18 0 0)", "oklch(0.92 0 0)", "oklch(0.27 0 0)", "oklch(0.72 0 0)", "oklch(0.32 0 0)"],
}

/** The theme's colours as tokens, so it holds inside the block whatever the page wears. */
export function themeStyle(theme: Settings["theme"]): React.CSSProperties {
  if (theme === "auto") return {}
  const [back, ink, soft, faint, line] = PAPER[theme]
  return {
    "--background": back,
    "--card": back,
    "--foreground": ink,
    "--card-foreground": ink,
    "--accent-foreground": ink,
    "--primary": ink,
    "--primary-foreground": back,
    "--muted": soft,
    "--accent": soft,
    "--muted-foreground": faint,
    "--border": line,
    "--input": line,
    "--ring": faint,
    colorScheme: theme === "dark" ? "dark" : "light",
  } as React.CSSProperties
}
