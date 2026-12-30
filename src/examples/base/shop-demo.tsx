"use client"

import { useParams } from "next/navigation"

import {
  Shop,
  type ShopOrderResult,
  type ShopProduct,
} from "@/registry/bases/base/blocks/shop/components/shop"

// A flat drawing per product, so the demo needs no image files.
const drawing = (shape: number, tone: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(${tone} 30% 88%)"/>${
      [
        `<circle cx="50" cy="52" r="26" fill="hsl(${tone} 35% 45%)"/>`,
        `<rect x="28" y="24" width="44" height="54" rx="8" fill="hsl(${tone} 35% 45%)"/>`,
        `<path d="M50 20 80 76H20Z" fill="hsl(${tone} 35% 45%)"/>`,
      ][shape % 3]
    }</svg>`
  )}`

const TEXT = {
  en: {
    categories: ["Kitchen", "Desk", "Bags"],
    colour: "Colour",
    size: "Size",
    colours: ["Sand", "Slate"],
    sizes: ["Small", "Medium", "Large"],
    products: [
      ["Stoneware mug", "Holds a generous cup."],
      ["Linen apron", "Washed linen with two pockets."],
      ["Dotted notebook", "Lies flat when open."],
      ["Desk tray", "Keeps pens and keys together."],
      ["Canvas tote", "Heavy canvas with long handles."],
      ["Travel pouch", "Zipped, with a wipe-clean lining."],
    ],
    delivery: [
      ["Standard delivery", "Three to five days"],
      ["Express delivery", "Next working day"],
      ["Collect in person", "Ready in one day"],
    ],
    payment: [
      ["Pay on delivery", "Cash or card at the door"],
      ["Bank transfer", "Details arrive with the order"],
    ],
  },
  ar: {
    categories: ["المطبخ", "المكتب", "الحقائب"],
    colour: "اللون",
    size: "المقاس",
    colours: ["رملي", "رمادي"],
    sizes: ["صغير", "وسط", "كبير"],
    products: [
      ["كوب خزفي", "يتسع لقدر وافر."],
      ["مريلة كتان", "كتان مغسول بجيبين."],
      ["دفتر منقّط", "يبقى مسطّحًا عند فتحه."],
      ["صينية مكتب", "تجمع الأقلام والمفاتيح."],
      ["حقيبة قماشية", "قماش سميك بمقبضين طويلين."],
      ["حافظة سفر", "بسحّاب وبطانة سهلة المسح."],
    ],
    delivery: [
      ["توصيل عادي", "من ثلاثة إلى خمسة أيام"],
      ["توصيل سريع", "يوم العمل التالي"],
      ["استلام شخصي", "جاهز خلال يوم"],
    ],
    payment: [
      ["الدفع عند الاستلام", "نقدًا أو بالبطاقة عند الباب"],
      ["تحويل مصرفي", "تصلك البيانات مع الطلب"],
    ],
  },
}

function demoProducts(t: (typeof TEXT)["en"]): ShopProduct[] {
  const colour = {
    id: "colour",
    name: t.colour,
    values: [
      { id: "sand", name: t.colours[0] },
      { id: "slate", name: t.colours[1] },
    ],
  }
  const size = {
    id: "size",
    name: t.size,
    values: ["s", "m", "l"].map((id, i) => ({ id, name: t.sizes[i] })),
  }
  const plain = (price: number, stock: number) => [{ id: "one", price, stock }]
  const list: Pick<ShopProduct, "axes" | "variants">[] = [
    { variants: plain(1400, 12) },
    {
      axes: [colour, size],
      // Slate is not made in small; sand is sold out in large.
      variants: [
        { id: "sand-s", values: { colour: "sand", size: "s" }, price: 2800, stock: 4 },
        { id: "sand-m", values: { colour: "sand", size: "m" }, price: 2800, stock: 2 },
        { id: "sand-l", values: { colour: "sand", size: "l" }, price: 3000, stock: 0 },
        { id: "slate-m", values: { colour: "slate", size: "m" }, price: 2800, stock: 6 },
        { id: "slate-l", values: { colour: "slate", size: "l" }, price: 3000, stock: 1 },
      ],
    },
    { variants: plain(900, 40) },
    { variants: plain(2200, 0) },
    {
      axes: [colour],
      variants: [
        { id: "sand", values: { colour: "sand" }, price: 1900, stock: 5 },
        { id: "slate", values: { colour: "slate" }, price: 1900, stock: 3 },
      ],
    },
    { variants: plain(1600, 7) },
  ]
  return list.map((product, i) => ({
    ...product,
    id: `product-${i}`,
    name: t.products[i][0],
    description: t.products[i][1],
    category: t.categories[[0, 0, 1, 1, 2, 2][i]],
    images: [drawing(i, i * 55 + 20), drawing(i + 1, i * 55 + 40)],
  }))
}

// Stands in for a server action.
async function placeOrder(): Promise<ShopOrderResult> {
  await new Promise((resolve) => setTimeout(resolve, 700))
  return { ok: true, number: "SO-10482" }
}

export default function ShopDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]

  return (
    <Shop
      products={demoProducts(t)}
      currency="USD"
      deliveries={[
        { id: "standard", name: t.delivery[0][0], detail: t.delivery[0][1], fee: 400 },
        { id: "express", name: t.delivery[1][0], detail: t.delivery[1][1], fee: 900 },
        { id: "collect", name: t.delivery[2][0], detail: t.delivery[2][1], fee: 0, needsAddress: false },
      ]}
      payments={t.payment.map(([name, detail], i) => ({ id: `pay-${i}`, name, detail }))}
      storageKey="shop-demo"
      placeOrder={placeOrder}
    />
  )
}
