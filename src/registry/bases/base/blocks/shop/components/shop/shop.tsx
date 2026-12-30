"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, CircleCheck, ShoppingCart } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import {
  addLine,
  attemptSignature,
  filterProducts,
  fromPrice,
  lineId,
  MAX_LINES,
  resolveLines,
  setQuantity,
  type CartLine,
  type ShopProduct,
  type ShopSort,
} from "./catalog"
import {
  Checkout,
  normalizePhone,
  type CheckoutFields,
  type DeliveryOption,
  type FieldError,
  type PaymentOption,
} from "./checkout"
import { SHOP_DICTIONARY, type ShopLang, type ShopStrings } from "./dictionary"
import { formatMoney } from "./money"
import { Picture } from "./parts"
import { ProductView } from "./product-view"
import { useShopCart } from "./use-shop-cart"

export type ShopOrder = {
  /** Store it with the order: a repeat must return that order, not make another. */
  idempotencyKey: string
  /** `shownPrice` is what the shopper saw for one piece. Compare it, never charge it. */
  lines: { productId: string; variantId: string; quantity: number; shownPrice: number }[]
  contact: { name: string; phone: string; email?: string }
  deliveryId: string
  address?: { city: string; street: string }
  paymentId: string
  note: string
  shownTotal: number
}

export type ShopOrderResult = { ok: true; number: string } | { ok: false; error?: string }

export type ShopProps = {
  /** Already in the reader's language. */
  products: ShopProduct[]
  /** ISO 4217 code. */
  currency: string
  deliveries: DeliveryOption[]
  payments: PaymentOption[]
  placeOrder: (order: ShopOrder) => Promise<ShopOrderResult>
  /** Give each shop its own when one site has several. */
  storageKey?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ShopLang
  strings?: Partial<ShopStrings>
  className?: string
}

type View = { name: "grid" } | { name: "product"; id: string } | { name: "cart" } | { name: "done"; number: string; total: number }

const SORTS: ShopSort[] = ["featured", "priceUp", "priceDown", "name"]
const SELECT =
  "h-11 min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

export function Shop({
  products,
  currency,
  deliveries,
  payments,
  placeOrder,
  storageKey = "shop-cart",
  lang,
  strings,
  className,
}: ShopProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...SHOP_DICTIONARY[locale], ...strings }
  const money = (value: number) => formatMoney(value, currency, locale)

  const cart = useShopCart(storageKey)
  const resolved = resolveLines(cart.lines, products)
  const count = cart.lines.reduce((sum, line) => sum + line.quantity, 0)

  const [wanted, setView] = React.useState<View>({ name: "grid" })
  // A product the app has withdrawn closes; no other one takes its place.
  const product = wanted.name === "product" ? products.find((p) => p.id === wanted.id) : undefined
  const view: View = wanted.name === "product" && !product ? { name: "grid" } : wanted

  const [query, setQuery] = React.useState("")
  const [category, setCategory] = React.useState("")
  const [sort, setSort] = React.useState<ShopSort>("featured")
  const categories = [...new Set(products.map((p) => p.category))]
  const picked = categories.includes(category) ? category : ""
  const shown = filterProducts(products, { query, category: picked, sort })

  const [fields, setFields] = React.useState<CheckoutFields>({
    name: "", phone: "", email: "", city: "", address: "", note: "", delivery: null, payment: null,
  })
  const [errors, setErrors] = React.useState<Partial<Record<FieldError, boolean>>>({})
  const delivery = fields.delivery === null ? deliveries[0] : deliveries.find((d) => d.id === fields.delivery)
  const payment = fields.payment === null ? payments[0] : payments.find((p) => p.id === fields.payment)

  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const [announce, setAnnounce] = React.useState("")
  const sending = React.useRef(false)

  const heading = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)
  const lastOpened = React.useRef("")
  const root = React.useRef<HTMLDivElement>(null)
  const viewKey = view.name === "product" ? view.id : view.name
  React.useEffect(() => {
    if (!moved.current) return
    // Coming back to the grid returns focus to the product that was open.
    const card =
      viewKey === "grid"
        ? [...(root.current?.querySelectorAll<HTMLElement>("[data-product]") ?? [])].find(
            (el) => el.dataset.product === lastOpened.current
          )
        : undefined
    ;(card ?? heading.current)?.focus()
  }, [viewKey])

  function go(next: View) {
    moved.current = true
    if (next.name === "product") lastOpened.current = next.id
    setFailure(null)
    setView(next)
  }

  async function submit() {
    if (sending.current) return
    const lines: CartLine[] = cart.read()
    const priced = resolveLines(lines, products)
    if (!priced.length || priced.some((line) => line.problem)) return
    const name = fields.name.trim()
    const phone = normalizePhone(fields.phone)
    const email = fields.email.trim()
    const needsAddress = delivery?.needsAddress !== false
    const city = needsAddress ? fields.city.trim() : ""
    const street = needsAddress ? fields.address.trim() : ""
    const found = {
      name: !name,
      phone: !phone,
      email: !!email && !/^[^\s@]+@[^\s@]+$/.test(email),
      city: needsAddress && !city,
      address: needsAddress && street.length < 3,
      delivery: !delivery,
      payment: !payment,
    }
    setErrors(found)
    if (!phone || !delivery || !payment || Object.values(found).some(Boolean)) return

    sending.current = true
    setBusy(true)
    setFailure(null)
    const key = cart.takeKey(attemptSignature(lines, [delivery.id, payment.id, city, street]))
    const total = priced.reduce((sum, line) => sum + line.total, 0) + delivery.fee
    let result: ShopOrderResult
    try {
      result = await placeOrder({
        idempotencyKey: key,
        lines: priced.map(({ line, variant }) => ({
          productId: line.productId,
          variantId: line.variantId,
          quantity: line.quantity,
          shownPrice: variant!.price,
        })),
        contact: { name, phone, email: email || undefined },
        deliveryId: delivery.id,
        address: needsAddress ? { city, street } : undefined,
        paymentId: payment.id,
        note: fields.note.trim(),
        shownTotal: total,
      })
    } catch {
      result = { ok: false }
    }
    sending.current = false
    setBusy(false)
    if (!result.ok) return setFailure(result.error ?? "")
    cart.settle(key, lines)
    setFields((current) => ({ ...current, note: "" }))
    go({ name: "done", number: result.number, total })
  }

  const title =
    view.name === "product" ? product!.name : view.name === "cart" ? t.cartTitle : view.name === "done" ? t.doneTitle : t.shop

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="shop"
      className={cn("w-full bg-background text-start text-foreground", className)}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-5 p-4">
        <span role="status" className="sr-only">
          {announce}
        </span>
        {(view.name === "product" || view.name === "cart") && (
          <Button type="button" variant="ghost" className="-ms-2 h-11 self-start" disabled={busy} onClick={() => go({ name: "grid" })}>
            <ArrowLeft className="rtl:rotate-180" aria-hidden />
            {t.back}
          </Button>
        )}
        {view.name !== "done" && (
          <div className="flex items-center justify-between gap-3">
            <h2 ref={heading} tabIndex={-1} className="m-0 min-w-0 text-2xl font-bold break-words text-foreground outline-none">
              {title}
            </h2>
            {view.name !== "cart" && (
              <Button
                type="button"
                variant="outline"
                data-slot="shop-cart-button"
                className="h-11 shrink-0"
                aria-label={`${t.viewCart} (${count})`}
                onClick={() => go({ name: "cart" })}
              >
                <ShoppingCart aria-hidden />
                {t.cart}
                <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground tabular-nums">{count}</span>
              </Button>
            )}
          </div>
        )}

        {view.name === "grid" &&
          (products.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">{t.empty}</div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="search"
                  aria-label={t.search}
                  placeholder={t.search}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="h-11 w-full text-base sm:w-auto sm:flex-1"
                />
                <select aria-label={t.category} value={picked} onChange={(e) => setCategory(e.target.value)} className={cn(SELECT, "flex-1 sm:flex-none")}>
                  <option value="">{`${t.category}: ${t.all}`}</option>
                  {categories.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <select aria-label={t.sort} value={sort} onChange={(e) => setSort(e.target.value as ShopSort)} className={cn(SELECT, "flex-1 sm:flex-none")}>
                  {SORTS.map((key) => (
                    <option key={key} value={key}>
                      {t[key]}
                    </option>
                  ))}
                </select>
              </div>
              <div role="status" className="text-sm text-muted-foreground">
                {shown.length ? t.results.replace("{n}", String(shown.length)) : t.noResults}
              </div>
              <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 lg:grid-cols-4">
                {shown.map((item) => {
                  const soldOut = item.variants.every((v) => v.stock < 1)
                  const varies = new Set(item.variants.map((v) => v.price)).size > 1
                  return (
                    <li key={item.id} className="m-0 min-w-0">
                      <button
                        type="button"
                        data-product={item.id}
                        onClick={() => go({ name: "product", id: item.id })}
                        className="flex h-full w-full flex-col gap-2 rounded-xl border bg-card p-2 text-start outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <Picture src={item.images?.[0]} className={cn("aspect-square w-full", soldOut && "opacity-50")} />
                        <span className="line-clamp-2 font-medium break-words">{item.name}</span>
                        <span className="mt-auto text-sm">
                          {varies ? t.from.replace("{price}", money(fromPrice(item))) : <bdi>{money(fromPrice(item))}</bdi>}
                          {soldOut && <span className="block text-destructive">{t.soldOut}</span>}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          ))}

        {view.name === "product" && (
          <ProductView
            key={product!.id}
            product={product!}
            held={(variantId) =>
              cart.lines.find((l) => l.productId === product!.id && l.variantId === variantId)?.quantity ?? 0
            }
            cartFull={cart.lines.length >= MAX_LINES}
            ready={cart.ready}
            money={money}
            t={t}
            onAdd={(variantId, quantity, seen) => {
              const line = { productId: product!.id, variantId, quantity, seen }
              // Read the store, not this render: two clicks may land before it repaints.
              const stock = product!.variants.find((v) => v.id === variantId)!.stock
              const has = cart.read().find((l) => lineId(l) === lineId(line))?.quantity ?? 0
              if (has + quantity > stock) return
              cart.setLines((lines) => addLine(lines, line))
              // A repeat of the same text would not be read again.
              setAnnounce((said) => t.added.replace("{name}", product!.name) + (said.endsWith(" ") ? "" : " "))
            }}
          />
        )}

        {view.name === "cart" &&
          (cart.lines.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">{t.cartEmpty}</div>
          ) : (
            <Checkout
              lines={resolved}
              fields={fields}
              errors={errors}
              deliveries={deliveries}
              payments={payments}
              delivery={delivery}
              payment={payment}
              busy={busy}
              failure={failure}
              money={money}
              t={t}
              onChange={(patch) => {
                setFields((current) => ({ ...current, ...patch }))
                setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(patch).map((k) => [k, false])) }))
              }}
              onQuantity={(id, quantity) => {
                setFailure(null)
                cart.setLines((lines) => setQuantity(lines, id, quantity))
                // The pressed button leaves with its line.
                if (quantity < 1) heading.current?.focus()
              }}
              onSubmit={submit}
            />
          ))}

        {view.name === "done" && (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <CircleCheck className="size-12 text-primary" aria-hidden />
            <h2 ref={heading} tabIndex={-1} className="m-0 text-2xl font-bold text-foreground outline-none">
              {title}
            </h2>
            <div className="text-muted-foreground">{t.number}</div>
            <div data-slot="shop-order-number" className="text-xl font-semibold break-all">
              <bdi>{view.number}</bdi>
            </div>
            <div>
              {t.total}: <bdi>{money(view.total)}</bdi>
            </div>
            <div className="text-sm text-muted-foreground">{t.doneText}</div>
            <Button type="button" variant="outline" className="mt-4 h-11" onClick={() => go({ name: "grid" })}>
              {t.again}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
