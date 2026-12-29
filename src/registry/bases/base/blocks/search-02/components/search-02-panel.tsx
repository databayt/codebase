"use client"

import * as React from "react"
import { Command } from "cmdk"
import {
  FileIcon,
  LifeBuoyIcon,
  SearchIcon,
  SunMoonIcon,
  UserIcon,
} from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"
import type {
  Search02Dictionary,
  Search02Item,
} from "@/registry/bases/base/blocks/search-02/components/search-02"

const icons = {
  files: FileIcon,
  people: UserIcon,
  help: LifeBuoyIcon,
  appearance: SunMoonIcon,
}

export type Search02Category = keyof typeof icons

const categories = Object.keys(icons) as Search02Category[]

const surface = "border bg-popover text-popover-foreground shadow-xl"

/** NFKD splits أ إ آ into alef plus a mark, so dropping the marks folds them together. */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "")
    .replace(/\u0671/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase()

const compact = "(hover: none), (max-width: 639px)"

function subscribe(notify: () => void) {
  const query = window.matchMedia(compact)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}

// A press on a button must not take the caret out of the search box.
const keepFocus = (event: React.MouseEvent) => event.preventDefault()

export function Search02Panel({
  dictionary,
  inputRef,
  onSelect,
}: {
  dictionary: Search02Dictionary
  inputRef: React.Ref<HTMLInputElement>
  onSelect: (item: Search02Item) => void
}) {
  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState<Search02Category | null>(null)
  const [preview, setPreview] = React.useState<Search02Category | null>(null)
  const [moved, setMoved] = React.useState(false)
  const [picked, setPicked] = React.useState("")
  const reduce = useReducedMotion()
  // Without a pointer to hover with, the list is there from the start.
  const touch = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(compact).matches,
    () => false
  )

  React.useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") setMoved(true)
    }
    document.addEventListener("pointermove", onMove)
    return () => document.removeEventListener("pointermove", onMove)
  }, [])

  const listed = touch || query !== "" || category !== null
  const words = fold(query).split(/\s+/).filter(Boolean)
  const groups = categories
    .filter((id) => category === null || category === id)
    .map((id) => ({
      id,
      items: dictionary.items.filter((item) => {
        if (item.category !== id) return false
        const text = fold(
          `${item.title} ${item.hint} ${dictionary.categories[id]}`
        )
        return words.every((word) => text.includes(word))
      }),
    }))
    .filter((group) => group.items.length > 0)
  const ids = groups.flatMap((group) => group.items.map((item) => item.id))
  const current = ids.includes(picked) ? picked : (ids[0] ?? "")

  const pick = (id: Search02Category) => {
    setPreview(null)
    setPicked("")
    setCategory((value) => (value === id ? null : id))
  }

  const transition = reduce
    ? { duration: 0 }
    : { duration: 0.25, ease: "easeOut" as const }

  return (
    <Command
      loop
      shouldFilter={false}
      value={current}
      onValueChange={setPicked}
      label={dictionary.dialogTitle}
      className="flex items-start"
    >
      <div
        className={cn(surface, "min-w-0 flex-1 overflow-hidden rounded-[1.75rem]")}
      >
        <div className="flex h-14 items-center gap-3 px-5">
          <SearchIcon
            aria-hidden="true"
            className="size-5 shrink-0 text-muted-foreground"
          />
          <Command.Input
            ref={inputRef}
            value={query}
            onValueChange={(value) => {
              setQuery(value)
              setPicked("")
            }}
            placeholder={
              preview ? dictionary.categories[preview] : dictionary.placeholder
            }
            className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </div>

        <AnimatePresence initial={false}>
          {listed && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: "auto" }}
              exit={{ height: 0 }}
              transition={transition}
              className="overflow-hidden"
            >
              <div
                role="group"
                aria-label={dictionary.chipsLabel}
                className="flex gap-1 overflow-x-auto border-t px-3 py-2"
              >
                {categories.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={category === id}
                    onMouseDown={keepFocus}
                    onClick={() => pick(id)}
                    className="h-9 shrink-0 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {dictionary.categories[id]}
                  </button>
                ))}
              </div>
              <Command.List className="max-h-[min(22rem,50dvh)] scroll-py-2 overflow-y-auto border-t p-2">
                <Command.Empty className="py-10 text-center text-sm text-muted-foreground">
                  {dictionary.empty}
                </Command.Empty>
                {groups.map((group) => {
                  const Icon = icons[group.id]
                  return (
                    <Command.Group
                      key={group.id}
                      heading={dictionary.categories[group.id]}
                      className="**:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:py-2 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground"
                    >
                      {group.items.map((item) => (
                        <Command.Item
                          key={item.id}
                          value={item.id}
                          onSelect={() => onSelect(item)}
                          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-sm select-none data-[selected=true]:bg-muted"
                        >
                          <Icon
                            aria-hidden="true"
                            className="size-4 shrink-0 text-muted-foreground"
                          />
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {item.title}
                          </span>
                          <span className="max-w-[45%] shrink-0 truncate text-xs text-muted-foreground">
                            {item.hint}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  )
                })}
              </Command.List>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {moved &&
          !listed &&
          categories.map((id, index) => {
            const Icon = icons[id]
            const closed = { width: "0rem", marginInlineStart: "0rem", opacity: 0 }
            return (
              <motion.button
                key={id}
                type="button"
                aria-label={dictionary.categories[id]}
                initial={closed}
                animate={{ width: "3.5rem", marginInlineStart: "0.5rem", opacity: 1 }}
                exit={closed}
                transition={{ ...transition, delay: reduce ? 0 : index * 0.05 }}
                onMouseEnter={() => setPreview(id)}
                onMouseLeave={() => setPreview(null)}
                onFocus={() => setPreview(id)}
                onBlur={() => setPreview(null)}
                onMouseDown={keepFocus}
                onClick={() => pick(id)}
                className={cn(
                  surface,
                  "flex h-14 shrink-0 items-center justify-center overflow-hidden rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
              </motion.button>
            )
          })}
      </AnimatePresence>
    </Command>
  )
}
