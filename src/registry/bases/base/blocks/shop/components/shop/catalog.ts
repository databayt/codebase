export const MAX_LINES = 50
export const MAX_QUANTITY = 999

export type ShopAxis = { id: string; name: string; values: { id: string; name: string }[] }
/** One combination that really exists. `price` is in minor units, `stock` in whole pieces. */
export type ShopVariant = {
  id: string
  values?: Record<string, string>
  price: number
  stock: number
}
export type ShopProduct = {
  id: string
  name: string
  category: string
  description?: string
  images?: string[]
  axes?: ShopAxis[]
  variants: ShopVariant[]
}
/** `seen` is the price the shopper saw. It only says that a price moved; it is never charged. */
export type CartLine = { productId: string; variantId: string; quantity: number; seen: number }
export type Attempt = { key: string; sig: string; at: number }
export type CartData = { lines: CartLine[]; attempt: Attempt | null; settled: string[] }
export type Choice = Record<string, string>
export type ShopSort = "featured" | "priceUp" | "priceDown" | "name"

export const lineId = (line: { productId: string; variantId: string }) =>
  JSON.stringify([line.productId, line.variantId])

const clamp = (quantity: number) =>
  Math.min(Math.max(Math.floor(quantity) || 1, 1), MAX_QUANTITY)

export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const id = lineId(line)
  if (lines.some((other) => lineId(other) === id)) {
    return lines.map((other) =>
      lineId(other) === id
        ? { ...line, quantity: clamp(other.quantity + line.quantity) }
        : other
    )
  }
  return lines.length < MAX_LINES ? [...lines, { ...line, quantity: clamp(line.quantity) }] : lines
}

export function setQuantity(lines: CartLine[], id: string, quantity: number): CartLine[] {
  if (quantity < 1) return lines.filter((line) => lineId(line) !== id)
  return lines.map((line) =>
    lineId(line) === id ? { ...line, quantity: clamp(quantity) } : line
  )
}

/** Takes an order's pieces out of the cart and leaves anything added since. */
export function subtractLines(lines: CartLine[], sent: { productId: string; variantId: string; quantity: number }[]) {
  const ordered = new Map(sent.map((line) => [lineId(line), line.quantity]))
  return lines.flatMap((line) => {
    const left = line.quantity - (ordered.get(lineId(line)) ?? 0)
    return left > 0 ? [{ ...line, quantity: left }] : []
  })
}

const isText = (value: unknown): value is string => typeof value === "string"

/** Storage can hold anything, so only version 1 is read and every field is checked. */
export function parseCart(raw: string | null): CartData {
  let data: { v?: unknown; lines?: unknown; attempt?: unknown; settled?: unknown } = {}
  try {
    data = JSON.parse(raw ?? "") ?? {}
  } catch {}
  if (data.v !== 1) return { lines: [], attempt: null, settled: [] }
  let lines: CartLine[] = []
  for (const line of Array.isArray(data.lines) ? data.lines : []) {
    if (!isText(line?.productId) || !isText(line.variantId)) continue
    if (!Number.isInteger(line.quantity) || line.quantity < 1) continue
    lines = addLine(lines, {
      productId: line.productId,
      variantId: line.variantId,
      quantity: line.quantity,
      seen: Number.isSafeInteger(line.seen) ? line.seen : -1,
    })
  }
  const attempt = data.attempt as Attempt | null | undefined
  return {
    lines,
    attempt:
      isText(attempt?.key) && isText(attempt.sig) && typeof attempt.at === "number"
        ? attempt
        : null,
    settled: Array.isArray(data.settled) ? data.settled.filter(isText) : [],
  }
}

export type ResolvedLine = {
  id: string
  line: CartLine
  product?: ShopProduct
  variant?: ShopVariant
  total: number
  /** Why this line cannot be ordered as it stands. */
  problem: "gone" | "soldOut" | "tooMany" | null
  priceChanged: boolean
}

/** Prices the stored lines from the products as they are now. */
export function resolveLines(lines: CartLine[], products: ShopProduct[]): ResolvedLine[] {
  const byId = new Map(products.map((product) => [product.id, product]))
  return lines.map((line) => {
    const product = byId.get(line.productId)
    const variant = product?.variants.find((v) => v.id === line.variantId)
    const problem = !variant
      ? "gone"
      : variant.stock < 1
        ? "soldOut"
        : line.quantity > variant.stock
          ? "tooMany"
          : null
    return {
      id: lineId(line),
      line,
      product,
      variant,
      problem,
      total: problem ? 0 : variant!.price * line.quantity,
      priceChanged: !!variant && line.seen >= 0 && line.seen !== variant.price,
    }
  })
}

const matches = (variant: ShopVariant, choice: Choice) =>
  Object.entries(choice).every(([axis, value]) => variant.values?.[axis] === value)

/** The variant that the choices name, once every axis has one. */
export function findVariant(product: ShopProduct, choice: Choice) {
  const axes = product.axes ?? []
  if (!axes.length) return product.variants[0]
  if (axes.some((axis) => !choice[axis.id])) return undefined
  return product.variants.find((variant) => matches(variant, choice))
}

/** How a value looks next to the other choices already made. */
export function valueState(product: ShopProduct, choice: Choice, axis: string, value: string) {
  const own = product.variants.filter((v) => v.values?.[axis] === value)
  const fitting = own.filter((v) => matches(v, { ...choice, [axis]: value }))
  return {
    /** Nothing with this value can be bought at all. */
    disabled: !own.some((v) => v.stock > 0),
    state: !fitting.length ? "missing" : fitting.some((v) => v.stock > 0) ? "ok" : "soldOut",
  } as const
}

/** A choice that no combination allows drops the others instead of staying stuck. */
export function choose(product: ShopProduct, choice: Choice, axis: string, value: string): Choice {
  const next = { ...choice, [axis]: value }
  return product.variants.some((v) => matches(v, next)) ? next : { [axis]: value }
}

export const fromPrice = (product: ShopProduct) => {
  const inStock = product.variants.filter((v) => v.stock > 0)
  const prices = (inStock.length ? inStock : product.variants).map((v) => v.price)
  return prices.length ? Math.min(...prices) : 0
}

const fold = (text: string) =>
  text
    .toLocaleLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")

export function filterProducts(
  products: ShopProduct[],
  { query, category, sort }: { query: string; category: string; sort: ShopSort }
) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const found = products.filter((product) => {
    if (category && product.category !== category) return false
    const text = fold(`${product.name} ${product.category} ${product.description ?? ""}`)
    return words.every((word) => text.includes(word))
  })
  if (sort === "name") found.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === "priceUp") found.sort((a, b) => fromPrice(a) - fromPrice(b))
  if (sort === "priceDown") found.sort((a, b) => fromPrice(b) - fromPrice(a))
  return found
}

/** Two submits with the same signature are one order being retried. */
export const attemptSignature = (lines: CartLine[], rest: string[]) =>
  JSON.stringify([lines.map((l) => `${lineId(l)}x${l.quantity}`).sort(), ...rest])
