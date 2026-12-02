"use client"

import * as React from "react"
import { LanguagesIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Header06MobileNav } from "@/registry/bases/base/blocks/header-06/components/header-06-mobile-nav"
import { Header06ModeSwitcher } from "@/registry/bases/base/blocks/header-06/components/header-06-mode-switcher"

export type Header06Link = {
  label: string
  href: string
  /** Marks the link for the page being viewed (aria-current). */
  current?: boolean
}

export type Header06Dictionary = {
  brand: { name: string; href: string }
  navLabel: string
  links: Header06Link[]
  /** The other locale, rendered as a single icon link. */
  language: {
    /** Accessible verb, e.g. "Switch language". */
    label: string
    /** Target language in its own script, e.g. "العربية". */
    name: string
    href: string
    lang: string
  }
  theme: { label: string }
  action: { label: string; href: string }
  menu: {
    label: string
    open: string
    close: string
    home: string
    settings: string
  }
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("size-4", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 20 12 4l8 16" />
      <path d="M7.5 13h9" />
    </svg>
  )
}

function LanguageLink({
  language,
}: {
  language: Header06Dictionary["language"]
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      nativeButton={false}
      render={
        <a href={language.href} hrefLang={language.lang} lang={language.lang} />
      }
    >
      <LanguagesIcon />
      <span className="sr-only">
        {language.label} - {language.name}
      </span>
    </Button>
  )
}

/** Scroll distance (px) after which the floating pill becomes a full-width bar. */
const MORPH_AFTER = 400

export function Header({
  dictionary,
  lang,
  hideUntilScroll = false,
}: {
  dictionary: Header06Dictionary
  lang: "en" | "ar"
  /** Keep the header out of sight; it appears only at the very top, once the visitor pushes upward there. */
  hideUntilScroll?: boolean
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const [isScrolled, setIsScrolled] = React.useState(false)
  const [revealed, setRevealed] = React.useState(!hideUntilScroll)

  React.useEffect(() => {
    let lastY = window.scrollY
    let touchY = 0

    const handleScroll = () => {
      const scrollTop = window.scrollY
      setIsScrolled(scrollTop > MORPH_AFTER)
      if (!hideUntilScroll) return

      // Anywhere below the top hides it; arriving back at the top by scrolling up shows it.
      if (scrollTop > 0) setRevealed(false)
      else if (lastY > 0) setRevealed(true)
      lastY = scrollTop
    }

    // Already at the top (the hero edge): an upward push reveals, a downward one hides.
    const handleWheel = (e: WheelEvent) => {
      if (window.scrollY > 0) return
      if (e.deltaY < 0) setRevealed(true)
      else if (e.deltaY > 0) setRevealed(false)
    }
    const handleTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY
    }
    const handleTouchMove = (e: TouchEvent) => {
      if (window.scrollY > 0) return
      if (e.touches[0].clientY - touchY > 10) setRevealed(true)
    }

    // Every load starts at the hero edge, not wherever the last visit left off.
    if (hideUntilScroll) {
      history.scrollRestoration = "manual"
      window.scrollTo(0, 0)
      lastY = 0
    }
    setRevealed(!hideUntilScroll)
    window.addEventListener("scroll", handleScroll, { passive: true })
    if (hideUntilScroll) {
      window.addEventListener("wheel", handleWheel, { passive: true })
      window.addEventListener("touchstart", handleTouchStart, { passive: true })
      window.addEventListener("touchmove", handleTouchMove, { passive: true })
    }
    return () => {
      if (hideUntilScroll) history.scrollRestoration = "auto"
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("wheel", handleWheel)
      window.removeEventListener("touchstart", handleTouchStart)
      window.removeEventListener("touchmove", handleTouchMove)
    }
  }, [hideUntilScroll])

  const hidden = hideUntilScroll && !revealed

  return (
    <div dir={dir}>
      {/* Desktop: floating pill that widens into a full bar after 400px */}
      <header
        className={cn(
          "fixed inset-x-0 z-80 hidden w-full md:block",
          "transition-[top,translate,opacity] duration-700 ease-linear",
          isScrolled ? "top-0" : "top-4",
          hidden
            ? "pointer-events-none -translate-y-[150%] opacity-0"
            : "translate-y-0 opacity-100"
        )}
      >
        <div
          className={cn(
            "transition-[width,max-width,background-color,border-radius,box-shadow,opacity] duration-700 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]",
            isScrolled
              ? "w-full rounded-none bg-background/95 opacity-100 shadow-none backdrop-blur-sm"
              : "mx-auto w-fit rounded-2xl bg-muted opacity-90 shadow-sm"
          )}
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex h-12 items-center justify-center gap-4">
              <div className="flex gap-6 md:gap-10">
                <a
                  href={dictionary.brand.href}
                  className="flex items-center gap-2 rounded-md text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <BrandMark />
                  <span className="font-bold">{dictionary.brand.name}</span>
                </a>
                <nav aria-label={dictionary.navLabel} className="flex gap-1">
                  {dictionary.links.map((link) => (
                    <a
                      key={link.href + link.label}
                      href={link.href}
                      aria-current={link.current ? "page" : undefined}
                      className={cn(
                        "flex h-8 items-center rounded-md px-3 text-sm font-medium text-foreground/60 transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                        link.current && "text-foreground"
                      )}
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-3 text-sm font-medium"
                  nativeButton={false}
                  render={<a href={dictionary.action.href} />}
                >
                  {dictionary.action.label}
                </Button>
                <LanguageLink language={dictionary.language} />
                <Header06ModeSwitcher label={dictionary.theme.label} />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Phone: its own bar with the full-screen menu */}
      <header
        className={cn(
          "top-0 z-80 w-full bg-background px-4 md:hidden",
          hideUntilScroll
            ? "fixed inset-x-0 transition-[translate,opacity] duration-500 ease-out"
            : "sticky",
          hidden && "pointer-events-none -translate-y-full opacity-0"
        )}
      >
        <div className="flex h-14 items-center">
          <Header06MobileNav dictionary={dictionary} />
        </div>
      </header>
    </div>
  )
}
