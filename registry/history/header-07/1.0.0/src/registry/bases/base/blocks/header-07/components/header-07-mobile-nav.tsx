"use client"

import * as React from "react"
import { MenuIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { Header07Dictionary } from "@/registry/bases/base/blocks/header-07/components/header-07"
import { Header07ModeSwitcher } from "@/registry/bases/base/blocks/header-07/components/header-07-mode-switcher"

export function Header07MobileNav({
  dictionary,
  lang,
}: {
  dictionary: Header07Dictionary
  lang: "en" | "ar"
}) {
  const [open, setOpen] = React.useState(false)
  const dir = lang === "ar" ? "rtl" : "ltr"

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" className="gap-2 px-2 md:hidden" />}
      >
        <MenuIcon aria-hidden="true" />
        <span className="text-base font-bold">{dictionary.menu.label}</span>
      </SheetTrigger>
      {/* The sheet portals out of the page, so it carries its own direction. */}
      <SheetContent
        dir={dir}
        side={dir === "rtl" ? "left" : "right"}
        showCloseButton
        className="gap-6 p-6"
      >
        <SheetTitle className="text-xl font-bold">
          {dictionary.brand.name}
        </SheetTitle>
        <SheetDescription className="sr-only">
          {dictionary.menu.description}
        </SheetDescription>
        <nav aria-label={dictionary.navLabel} className="flex flex-col gap-1">
          {dictionary.links.map((link) => (
            <a
              key={link.href + link.label}
              href={link.href}
              aria-current={link.current ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "rounded-md p-2 text-lg font-medium text-foreground/60 transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                link.current && "text-foreground"
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="mt-auto flex items-center justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">
            {dictionary.theme.label}
          </span>
          <Header07ModeSwitcher label={dictionary.theme.label} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
