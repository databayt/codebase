"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, CircleCheck, ShoppingBag } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
  addLine,
  attemptSignature,
  formatMoney,
  normalizePhone,
  resolveLines,
  setQuantity,
  subtotalOf,
  type CartLine,
  type MenuCategory,
} from "./cart"
import { Checkout, type DetailErrors, type Fulfillment, type OrderDetails } from "./checkout"
import { ORDER_MENU_DICTIONARY, type OrderMenuLang, type OrderMenuStrings } from "./dictionary"
import { ItemSheet } from "./item-sheet"
import { useOrderCart } from "./use-order-cart"

export type OrderRequest = {
  /** Store it with the order: a repeat must return that order, not make another. */
  idempotencyKey: string
  lines: CartLine[]
  name: string
  phone: string
  fulfillment: Fulfillment
  address?: string
  note: string
  /** What the customer was shown, in minor units. Compare it, never charge it. */
  shownTotal: number
}

export type OrderResult = { ok: true; reference?: string } | { ok: false; error?: string }

export type OrderMenuProps = {
  /** Already in the reader's language. Prices are whole minor units. */
  menu: MenuCategory[]
  /** ISO 4217 code. */
  currency: string
  placeOrder: (order: OrderRequest) => Promise<OrderResult>
  fulfillments?: Fulfillment[]
  /** In minor units. */
  deliveryFee?: number
  /** Give each menu its own when one site has several. */
  storageKey?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: OrderMenuLang
  strings?: Partial<OrderMenuStrings>
  className?: string
}

const BOTH: Fulfillment[] = ["pickup", "delivery"]

export function OrderMenu({
  menu,
  currency,
  placeOrder,
  fulfillments = BOTH,
  deliveryFee = 0,
  storageKey = "order-menu",
  lang,
  strings,
  className,
}: OrderMenuProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...ORDER_MENU_DICTIONARY[locale], ...strings }
  const money = (value: number) => formatMoney(value, currency, locale)

  const cart = useOrderCart(storageKey)
  const resolved = resolveLines(cart.lines, menu)
  const count = cart.lines.reduce((sum, line) => sum + line.quantity, 0)
  const categories = menu.filter((category) => category.items.length > 0)

  const [view, setView] = React.useState<"menu" | "checkout" | "done">("menu")
  const [sheet, setSheet] = React.useState<{ id: string; open: boolean }>({ id: "", open: false })
  const [announce, setAnnounce] = React.useState("")
  const [form, setForm] = React.useState<OrderDetails>({
    name: "",
    phone: "",
    fulfillment: fulfillments[0] ?? "pickup",
    address: "",
    note: "",
  })
  const [errors, setErrors] = React.useState<DetailErrors>({})
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const [reference, setReference] = React.useState<string>()
  const sending = React.useRef(false)

  // The app may switch a way of ordering off while the form is open.
  const details = fulfillments.includes(form.fulfillment)
    ? form
    : { ...form, fulfillment: fulfillments[0] ?? "pickup" }

  const id = React.useId()
  const heading = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)
  React.useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [view])

  function go(next: typeof view) {
    moved.current = true
    setFailure(null)
    setView(next)
  }

  const [active, setActive] = React.useState("")
  const current = categories.some((c) => c.id === active) ? active : categories[0]?.id
  const bar = React.useRef<HTMLDivElement>(null)
  const sectionId = (category: string) => `${id}-${category}`

  const ids = categories.map((c) => c.id).join("\n")
  React.useEffect(() => {
    if (view !== "menu") return
    function onScroll() {
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24
      let found = ""
      for (const category of ids.split("\n")) {
        const section = document.getElementById(`${id}-${category}`)
        if (section && section.getBoundingClientRect().top <= line) found = category
      }
      setActive(found)
    }
    window.addEventListener("scroll", onScroll, { capture: true, passive: true })
    return () => window.removeEventListener("scroll", onScroll, { capture: true })
  }, [ids, id, view])

  // Keep the current category's button in view. Relative scrolling works in both directions.
  React.useEffect(() => {
    const list = bar.current
    const button = list?.querySelector<HTMLElement>("[aria-current=true]")
    if (!list || !button) return
    const box = list.getBoundingClientRect()
    const own = button.getBoundingClientRect()
    if (own.left < box.left) list.scrollBy({ left: own.left - box.left - 16 })
    else if (own.right > box.right) list.scrollBy({ left: own.right - box.right + 16 })
  }, [current])

  function jump(category: string) {
    const section = document.getElementById(sectionId(category))
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    section?.querySelector("h3")?.focus({ preventScroll: true })
    section?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" })
    setActive(category)
  }

  async function submit() {
    if (sending.current) return
    const lines = cart.read()
    const priced = resolveLines(lines, menu)
    if (!priced.length || priced.some((line) => line.problem)) return
    const name = details.name.trim()
    const phone = normalizePhone(details.phone)
    const delivery = details.fulfillment === "delivery"
    const address = delivery ? details.address.trim() : ""
    const found = { name: !name, phone: !phone, address: delivery && address.length < 5 }
    setErrors(found)
    if (found.name || !phone || found.address) return

    sending.current = true
    setBusy(true)
    setFailure(null)
    const key = cart.takeKey(attemptSignature(lines, details.fulfillment, address))
    let result: OrderResult
    try {
      result = await placeOrder({
        idempotencyKey: key,
        lines,
        name,
        phone,
        fulfillment: details.fulfillment,
        address: delivery ? address : undefined,
        note: details.note.trim(),
        shownTotal: subtotalOf(priced) + (delivery ? deliveryFee : 0),
      })
    } catch {
      result = { ok: false }
    }
    sending.current = false
    setBusy(false)
    if (!result.ok) return setFailure(result.error ?? "")
    cart.settle(key, lines)
    setReference(result.reference)
    setForm((current) => ({ ...current, note: "" }))
    go("done")
  }

  const title = (text: string, visible = true) => (
    <h2
      ref={heading}
      tabIndex={-1}
      className={cn("m-0 text-2xl font-bold text-foreground outline-none", !visible && "sr-only")}
    >
      {text}
    </h2>
  )

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="order-menu"
      className={cn("w-full bg-background text-start text-foreground", className)}
    >
      <span role="status" className="sr-only">
        {announce}
      </span>

      {view === "menu" && (
        <>
          {title(t.menu, false)}
          {categories.length === 0 ? (
            <div className="px-4 py-16 text-center text-muted-foreground">{t.empty}</div>
          ) : (
            <nav
              aria-label={t.categories}
              className="sticky top-(--order-menu-top,0px) z-10 border-b bg-background"
            >
              <div ref={bar} className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 py-2.5">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    aria-current={category.id === current ? "true" : undefined}
                    onClick={() => jump(category.id)}
                    className="h-11 shrink-0 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-current:border-primary aria-current:bg-primary aria-current:text-primary-foreground"
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </nav>
          )}
          <div className="mx-auto max-w-5xl space-y-8 px-4 py-6">
            {categories.map((category) => (
              <section
                key={category.id}
                id={sectionId(category.id)}
                aria-labelledby={`${sectionId(category.id)}-title`}
                className="scroll-mt-[calc(var(--order-menu-top,0px)+4.5rem)]"
              >
                <h3
                  id={`${sectionId(category.id)}-title`}
                  tabIndex={-1}
                  className="m-0 mb-3 text-lg font-semibold text-foreground outline-none"
                >
                  {category.name}
                </h3>
                <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                  {category.items.map((item) => (
                    <li key={item.id} className="m-0 min-w-0">
                      <button
                        type="button"
                        data-item={item.id}
                        disabled={item.soldOut || !cart.ready}
                        onClick={() => setSheet({ id: item.id, open: true })}
                        className="flex h-full w-full gap-3 rounded-xl border bg-card p-3 text-start outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:hover:bg-card"
                      >
                        <span className={cn("flex min-w-0 flex-1 flex-col gap-1", item.soldOut && "opacity-60")}>
                          <span className="font-semibold break-words">{item.name}</span>
                          {item.description && (
                            <span className="line-clamp-2 text-sm text-muted-foreground">
                              {item.description}
                            </span>
                          )}
                          <span className="mt-auto pt-1 text-sm font-medium">
                            <bdi>{money(item.price)}</bdi>
                            {item.soldOut && <span className="text-destructive"> · {t.soldOut}</span>}
                          </span>
                        </span>
                        {item.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt=""
                            loading="lazy"
                            className="size-20 shrink-0 rounded-lg object-cover"
                          />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {count > 0 && (
            <div className="sticky bottom-0 z-10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button
                type="button"
                data-slot="order-cart-bar"
                onClick={() => go("checkout")}
                className="mx-auto flex h-14 w-full max-w-lg gap-3 rounded-full px-5 text-base shadow-lg"
              >
                <ShoppingBag aria-hidden />
                <span className="flex-1 text-start">{t.viewOrder}</span>
                <span className="rounded-full bg-background px-2 text-sm text-foreground">{count}</span>
                <bdi>{money(subtotalOf(resolved))}</bdi>
              </Button>
            </div>
          )}
        </>
      )}

      {view === "checkout" && (
        <div className="mx-auto max-w-lg px-4 py-4">
          <Button type="button" variant="ghost" className="-ms-2 mb-2 h-11" disabled={busy} onClick={() => go("menu")}>
            <ArrowLeft className="rtl:rotate-180" aria-hidden />
            {t.back}
          </Button>
          {title(t.yourOrder)}
          {cart.lines.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">{t.cartEmpty}</div>
          ) : (
            <Checkout
              lines={resolved}
              details={details}
              errors={errors}
              fulfillments={fulfillments}
              deliveryFee={deliveryFee}
              busy={busy}
              failure={failure}
              currency={currency}
              lang={locale}
              t={t}
              onChange={(patch) => {
                setForm({ ...details, ...patch })
                setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(patch).map((k) => [k, false])) }))
              }}
              onQuantity={(line, quantity) => {
                setFailure(null)
                cart.setLines((lines) => setQuantity(lines, line, quantity))
                // The pressed button leaves with its line.
                if (quantity < 1) heading.current?.focus()
              }}
              onSubmit={submit}
            />
          )}
        </div>
      )}

      {view === "done" && (
        <div className="mx-auto flex max-w-lg flex-col items-center gap-2 px-4 py-16 text-center">
          <CircleCheck className="size-12 text-primary" aria-hidden />
          {title(t.doneTitle)}
          <div className="text-muted-foreground">{t.doneText}</div>
          {reference && (
            <div className="font-semibold">
              {t.reference.split("{ref}")[0]}
              <bdi>{reference}</bdi>
              {t.reference.split("{ref}")[1]}
            </div>
          )}
          <Button type="button" variant="outline" className="mt-4 h-11" onClick={() => go("menu")}>
            {t.newOrder}
          </Button>
        </div>
      )}

      <ItemSheet
        item={categories.flatMap((c) => c.items).find((item) => item.id === sheet.id)}
        open={sheet.open}
        onClose={() => setSheet((s) => ({ ...s, open: false }))}
        cart={cart.lines}
        currency={currency}
        lang={locale}
        t={t}
        onAdd={(line) => {
          cart.setLines((lines) => addLine(lines, line))
          const name = categories.flatMap((c) => c.items).find((i) => i.id === line.itemId)?.name
          // A repeat of the same text would not be read again.
          setAnnounce((said) => t.added.replace("{name}", name ?? "") + (said.endsWith(" ") ? "" : " "))
          setSheet((s) => ({ ...s, open: false }))
        }}
      />
    </div>
  )
}
