"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"
import { SearchIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  Search02Panel,
  type Search02Category,
} from "@/registry/bases/base/blocks/search-02/components/search-02-panel"

export type Search02Item = {
  id: string
  category: Search02Category
  title: string
  hint: string
}

export type Search02Dictionary = {
  title: string
  description: string
  trigger: string
  dialogTitle: string
  dialogDescription: string
  placeholder: string
  empty: string
  chipsLabel: string
  /** `{title}` is replaced with the chosen row. */
  opened: string
  categories: Record<Search02Category, string>
  items: Search02Item[]
}

const never = () => () => {}

/** A search button that opens a spotlight bar near the top of the screen, also on Cmd/Ctrl+K. */
export function Search02({
  dictionary,
  lang,
  onSelect,
  className,
}: {
  dictionary: Search02Dictionary
  lang: "en" | "ar"
  onSelect?: (item: Search02Item) => void
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const [open, setOpen] = React.useState(false)
  const [chosen, setChosen] = React.useState<Search02Item | null>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const apple = React.useSyncExternalStore(
    never,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false
  )

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // `code` keeps the shortcut working on an Arabic keyboard layout.
      if (event.code !== "KeyK" || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      setOpen((value) => !value)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <section
      dir={dir}
      className={cn(
        "flex min-h-[36rem] w-full flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-20 text-center",
        className
      )}
    >
      <div className="flex max-w-md flex-col gap-2">
        <h2 className="font-heading text-3xl font-bold text-balance">
          {dictionary.title}
        </h2>
        <p className="text-pretty text-muted-foreground">
          {dictionary.description}
        </p>
      </div>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          ref={triggerRef}
          render={<Button variant="outline" />}
          className="h-12 w-full max-w-sm justify-start gap-3 rounded-full bg-background ps-4 pe-3 text-muted-foreground shadow-sm"
        >
          <SearchIcon aria-hidden="true" />
          <span className="flex-1 truncate text-start">
            {dictionary.trigger}
          </span>
          <KbdGroup dir="ltr" className="hidden sm:inline-flex">
            <Kbd>{apple ? "⌘" : "Ctrl"}</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/20 duration-200 motion-safe:data-closed:animate-out data-closed:fade-out-0 motion-safe:data-open:animate-in data-open:fade-in-0 dark:bg-black/60" />
          <Dialog.Popup
            dir={dir}
            initialFocus={inputRef}
            finalFocus={triggerRef}
            className="fixed inset-x-4 top-4 z-50 mx-auto max-w-xl outline-none duration-200 motion-safe:data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 motion-safe:data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 sm:top-[14dvh]"
          >
            <Dialog.Title className="sr-only">
              {dictionary.dialogTitle}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {dictionary.dialogDescription}
            </Dialog.Description>
            <Search02Panel
              dictionary={dictionary}
              inputRef={inputRef}
              onSelect={(item) => {
                setOpen(false)
                setChosen(item)
                onSelect?.(item)
              }}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {chosen && dictionary.opened.replace("{title}", chosen.title)}
      </p>
    </section>
  )
}
