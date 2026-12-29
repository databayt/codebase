"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export function scrollToSection(id: string) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
}

/** Section tabs that appear once the photos have scrolled away. */
export function ListingHeader({
  tabs,
  label,
  reserveLabel,
  onReserve,
  cardRef,
}: {
  tabs: { id: string; label: string }[]
  label: string
  reserveLabel: string
  onReserve: () => void
  /** The reserve card; its button moves up here once the card leaves the screen. */
  cardRef: React.RefObject<HTMLElement | null>
}) {
  const [state, setState] = React.useState({ visible: false, active: "", merged: false })
  const ids = tabs.map((tab) => tab.id).join(" ")

  React.useEffect(() => {
    const onScroll = () => {
      const [first = "", ...rest] = ids.split(" ")
      let active = first
      for (const id of rest) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 96) active = id
      }
      const photos = document.getElementById(first)?.getBoundingClientRect()
      const card = cardRef.current?.getBoundingClientRect()
      const next = {
        visible: !!photos && photos.bottom < 0,
        active,
        // A hidden card (small screens) has no height.
        merged: !!card && card.height > 0 && card.bottom < 64,
      }
      setState((prev) =>
        prev.visible === next.visible && prev.active === next.active && prev.merged === next.merged ? prev : next
      )
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [ids, cardRef])

  if (!state.visible) return null

  return (
    <nav aria-label={label} className="fixed inset-x-0 top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex h-full gap-5 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={state.active === tab.id ? "true" : undefined}
              onClick={() => scrollToSection(tab.id)}
              className={cn(
                "shrink-0 border-b-2 border-transparent px-1 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                state.active === tab.id && "border-foreground text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {state.merged && (
          <Button type="button" size="lg" onClick={onReserve}>
            {reserveLabel}
          </Button>
        )}
      </div>
    </nav>
  )
}
