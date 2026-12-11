import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Header07MobileNav } from "@/registry/bases/base/blocks/header-07/components/header-07-mobile-nav"
import { Header07ModeSwitcher } from "@/registry/bases/base/blocks/header-07/components/header-07-mode-switcher"

export type Header07Link = {
  label: string
  href: string
  /** Marks the link for the page being viewed (aria-current). */
  current?: boolean
  /** Shown but not clickable (a section that is not ready yet). */
  disabled?: boolean
}

export type Header07Dictionary = {
  brand: { name: string; href: string }
  navLabel: string
  links: Header07Link[]
  theme: { label: string }
  /** Optional trailing call to action, such as Sign in. */
  action?: { label: string; href: string }
  menu: { label: string; description: string }
}

function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 18"
      aria-hidden="true"
      className={cn("h-4 w-auto text-primary", className)}
      fill="none"
    >
      <circle cx="24" cy="9" r="9" fill="currentColor" />
      <line
        x1="8"
        y1="9"
        x2="40"
        y2="9"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  )
}

/**
 * Platform header: brand, a main navigation row, an optional action, a
 * light/dark switcher, and a menu sheet on small screens. Slots for search
 * or an account menu belong between the action and the switcher.
 */
export function Header({
  dictionary,
  lang,
  className,
}: {
  dictionary: Header07Dictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"

  return (
    <header
      dir={dir}
      className={cn(
        "sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm",
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4">
        <div className="flex items-center gap-6 md:gap-10">
          <a
            href={dictionary.brand.href}
            className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <BrandMark />
            <span className="text-base font-bold">{dictionary.brand.name}</span>
          </a>
          <nav
            aria-label={dictionary.navLabel}
            className="hidden items-center gap-8 md:flex"
          >
            {dictionary.links.map((link) => (
              <a
                key={link.href + link.label}
                href={link.disabled ? undefined : link.href}
                aria-current={link.current ? "page" : undefined}
                aria-disabled={link.disabled || undefined}
                className={cn(
                  "rounded-sm text-[15px] font-bold transition-colors outline-none hover:text-foreground/80 focus-visible:ring-3 focus-visible:ring-ring/50",
                  link.current ? "text-foreground" : "text-foreground/60",
                  link.disabled && "cursor-not-allowed opacity-60"
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1">
          {dictionary.action && (
            <Button
              variant="ghost"
              size="sm"
              className="hidden font-medium md:inline-flex"
              nativeButton={false}
              render={<a href={dictionary.action.href} />}
            >
              {dictionary.action.label}
            </Button>
          )}
          <Header07ModeSwitcher label={dictionary.theme.label} />
          <Header07MobileNav dictionary={dictionary} lang={lang} />
        </div>
      </div>
    </header>
  )
}
