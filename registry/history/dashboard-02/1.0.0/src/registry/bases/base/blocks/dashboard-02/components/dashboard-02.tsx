"use client"

import * as React from "react"
import {
  BellIcon,
  BikeIcon,
  CalendarIcon,
  CirclePlusIcon,
  PackageIcon,
  ReceiptIcon,
  SunIcon,
  TruckIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Dashboard02Account,
  type Dashboard02MenuKey,
} from "@/registry/bases/base/blocks/dashboard-02/components/dashboard-02-account"
import {
  Dashboard02Content,
  type Dashboard02ContentDictionary,
} from "@/registry/bases/base/blocks/dashboard-02/components/dashboard-02-content"

const icons = {
  today: SunIcon,
  repairs: WrenchIcon,
  add: CirclePlusIcon,
  parts: PackageIcon,
  customers: UsersIcon,
  calendar: CalendarIcon,
  invoices: ReceiptIcon,
  suppliers: TruckIcon,
}

export type Dashboard02NavItem = {
  href: string
  label: string
  icon: keyof typeof icons
  /** Also shown in the bottom tab bar on phones. */
  tab?: boolean
}

export type Dashboard02Dictionary = {
  name: string
  skip: string
  navLabel: string
  tabsLabel: string
  notifications: string
  account: string
  user: { name: string; email: string; initials: string }
  menu: Record<Dashboard02MenuKey, string>
  nav: Dashboard02NavItem[]
  content: Dashboard02ContentDictionary
}

/** The longest href that is the current path or one of its parents. */
function activeHref(items: Dashboard02NavItem[], current: string) {
  return items
    .filter((item) => current === item.href || current.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href
}

/** App shell: pill navigation in a sticky top bar, a tab bar at the bottom on phones. */
export function Dashboard02({
  dictionary,
  lang,
  width = "default",
  defaultCurrent = "/",
  onNavigate,
  onNotifications,
  onMenuSelect,
  children,
  className,
}: {
  dictionary: Dashboard02Dictionary
  lang: "en" | "ar"
  width?: "default" | "wide"
  defaultCurrent?: string
  onNavigate?: (href: string) => void
  onNotifications?: () => void
  onMenuSelect?: (key: Dashboard02MenuKey) => void
  children?: React.ReactNode
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const [current, setCurrent] = React.useState(defaultCurrent)
  const mainId = React.useId()
  const { nav } = dictionary
  const tabs = nav.filter((item) => item.tab)
  const measure = cn(
    "mx-auto w-full px-4 md:px-6",
    width === "wide" ? "max-w-screen-2xl" : "max-w-6xl"
  )

  const link = (item: Dashboard02NavItem, active: boolean) => ({
    href: item.href,
    "aria-current": active ? ("page" as const) : undefined,
    onClick: (event: React.MouseEvent) => {
      // Modified clicks keep opening a new tab.
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      event.preventDefault()
      setCurrent(item.href)
      onNavigate?.(item.href)
    },
  })

  const pillHref = activeHref(nav, current)
  const tabHref = activeHref(tabs, current)

  return (
    <div dir={dir} className={cn("min-h-dvh bg-muted/30", className)}>
      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        {dictionary.skip}
      </a>

      <header className="sticky top-0 z-40 border-b bg-background/75 backdrop-blur-md">
        <div className={cn(measure, "flex h-16 items-center gap-4")}>
          <div className="flex shrink-0 items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <BikeIcon aria-hidden="true" className="size-5" />
            </span>
            <span className="font-semibold md:sr-only xl:not-sr-only">
              {dictionary.name}
            </span>
          </div>

          <nav
            aria-label={dictionary.navLabel}
            className="hidden min-w-0 flex-1 gap-1 overflow-x-auto p-1 [scrollbar-width:none] md:flex"
          >
            {nav.map((item) => (
              <a
                key={item.href}
                {...link(item, item.href === pillHref)}
                className="shrink-0 rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="ms-auto flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon-lg"
              className="relative rounded-full"
              aria-label={dictionary.notifications}
              onClick={onNotifications}
            >
              <BellIcon aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute end-2 top-2 size-2 rounded-full bg-destructive ring-2 ring-background"
              />
            </Button>

            <Dashboard02Account
              dictionary={dictionary}
              dir={dir}
              onSelect={onMenuSelect}
            />
          </div>
        </div>
      </header>

      <main
        id={mainId}
        className={cn(
          measure,
          "pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pt-10 md:pb-12"
        )}
      >
        {children ?? (
          <Dashboard02Content
            title={nav.find((item) => item.href === pillHref)?.label ?? dictionary.name}
            dictionary={dictionary.content}
            lang={lang}
          />
        )}
      </main>

      <nav
        aria-label={dictionary.tabsLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="flex h-16">
          {tabs.map((item) => {
            const Icon = icons[item.icon]
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <a
                  {...link(item, item.href === tabHref)}
                  className="group flex size-full flex-col items-center justify-center gap-1 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                >
                  <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-primary group-aria-[current=page]:text-primary-foreground">
                    <Icon aria-hidden="true" className="size-4.5" />
                  </span>
                  <span className="max-w-full truncate px-1">{item.label}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
