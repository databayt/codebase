"use client"

import * as React from "react"
import { LanguagesIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import type { Header06Dictionary } from "@/registry/bases/base/blocks/header-06/components/header-06"
import { Header06ModeSwitcher } from "@/registry/bases/base/blocks/header-06/components/header-06-mode-switcher"

export function Header06MobileNav({
  dictionary,
  className,
}: {
  dictionary: Header06Dictionary
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  const { language } = dictionary

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            className={cn(
              "h-8 touch-manipulation justify-start gap-2.5 px-0! hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 active:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent",
              className
            )}
          />
        }
      >
        {/* Two bars that cross into an X while the menu is open */}
        <span className="relative size-4" aria-hidden="true">
          <span
            className={cn(
              "absolute start-0 block h-0.5 w-4 bg-foreground transition-all duration-100",
              open ? "top-[0.4rem] -rotate-45" : "top-1"
            )}
          />
          <span
            className={cn(
              "absolute start-0 block h-0.5 w-4 bg-foreground transition-all duration-100",
              open ? "top-[0.4rem] rotate-45" : "top-2.5"
            )}
          />
        </span>
        <span className="sr-only">
          {open ? dictionary.menu.close : dictionary.menu.open}
        </span>
        <span className="text-lg leading-none font-medium" aria-hidden="true">
          {dictionary.menu.label}
        </span>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        alignOffset={-16}
        sideOffset={14}
        className="h-(--available-height) w-(--available-width) max-w-none overflow-y-auto rounded-none border-none bg-background/90 p-0 shadow-none ring-0 backdrop-blur duration-100"
      >
        <div className="flex flex-col gap-12 overflow-auto px-6 py-6">
          <nav
            aria-label={dictionary.navLabel}
            className="flex flex-col gap-4"
          >
            <p className="text-sm font-medium text-muted-foreground">
              {dictionary.menu.label}
            </p>
            <ul className="flex flex-col gap-3">
              <li>
                <a
                  href={dictionary.brand.href}
                  onClick={() => setOpen(false)}
                  className="text-2xl font-medium"
                >
                  {dictionary.menu.home}
                </a>
              </li>
              {dictionary.links.map((link) => (
                <li key={link.href + link.label}>
                  <a
                    href={link.href}
                    aria-current={link.current ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "text-2xl font-medium text-foreground/60",
                      link.current && "text-foreground"
                    )}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={dictionary.action.href}
                  onClick={() => setOpen(false)}
                  className="text-2xl font-medium text-foreground/60"
                >
                  {dictionary.action.label}
                </a>
              </li>
            </ul>
          </nav>
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium text-muted-foreground">
              {dictionary.menu.settings}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={
                  <a
                    href={language.href}
                    hrefLang={language.lang}
                    lang={language.lang}
                    aria-label={language.label + " - " + language.name}
                  />
                }
              >
                <LanguagesIcon />
                {language.name}
              </Button>
              <Header06ModeSwitcher label={dictionary.theme.label} />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
