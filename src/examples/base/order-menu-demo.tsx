"use client"

import { useParams } from "next/navigation"

import {
  OrderMenu,
  type MenuCategory,
  type OrderResult,
} from "@/registry/bases/base/blocks/order-menu/components/order-menu"

const TEXT = {
  en: {
    categories: ["Wraps", "Bowls", "Sides", "Drinks"],
    size: "Size",
    sizes: ["Regular", "Large"],
    extras: "Extras",
    extraNames: ["Cheese", "Avocado", "Chilli sauce"],
    items: [
      ["Grilled chicken wrap", "Flatbread, greens and garlic sauce"],
      ["Falafel wrap", "Crisp falafel, pickles and tahini"],
      ["Rice bowl", "Rice, roasted vegetables and herbs"],
      ["Lentil bowl", "Warm lentils with lemon"],
      ["Potato wedges", "With a dip"],
      ["Green salad", "Seasonal leaves"],
      ["Fresh lemonade", "Made to order"],
      ["Mint tea", "Served hot"],
    ],
  },
  ar: {
    categories: ["اللفائف", "الأطباق", "المقبلات", "المشروبات"],
    size: "الحجم",
    sizes: ["عادي", "كبير"],
    extras: "إضافات",
    extraNames: ["جبن", "أفوكادو", "صلصة حارة"],
    items: [
      ["لفافة دجاج مشوي", "خبز رقيق وخضار وصلصة الثوم"],
      ["لفافة فلافل", "فلافل مقرمشة ومخلل وطحينة"],
      ["طبق أرز", "أرز وخضار مشوية وأعشاب"],
      ["طبق عدس", "عدس دافئ بالليمون"],
      ["بطاطس ودجز", "مع صلصة للتغميس"],
      ["سلطة خضراء", "أوراق الموسم"],
      ["عصير ليمون طازج", "يُحضّر عند الطلب"],
      ["شاي بالنعناع", "يُقدَّم ساخنًا"],
    ],
  },
}

function demoMenu(t: (typeof TEXT)["en"]): MenuCategory[] {
  const groups = [
    {
      id: "size",
      name: t.size,
      min: 1,
      max: 1,
      options: [
        { id: "regular", name: t.sizes[0], price: 0 },
        { id: "large", name: t.sizes[1], price: 200 },
      ],
    },
    {
      id: "extras",
      name: t.extras,
      min: 0,
      max: 2,
      options: [
        { id: "cheese", name: t.extraNames[0], price: 100 },
        { id: "avocado", name: t.extraNames[1], price: 150, soldOut: true },
        { id: "chilli", name: t.extraNames[2], price: 50 },
      ],
    },
  ]
  const prices = [750, 650, 900, 800, 350, 450, 300, 200]
  return t.categories.map((name, c) => ({
    id: `category-${c}`,
    name,
    items: [0, 1].map((i) => {
      const n = c * 2 + i
      return {
        id: `item-${n}`,
        name: t.items[n][0],
        description: t.items[n][1],
        price: prices[n],
        soldOut: n === 3,
        groups: c < 2 ? groups : undefined,
      }
    }),
  }))
}

// Stands in for a server action.
async function placeOrder(): Promise<OrderResult> {
  await new Promise((resolve) => setTimeout(resolve, 700))
  return { ok: true, reference: "A-104" }
}

export default function OrderMenuDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"

  return (
    <OrderMenu
      menu={demoMenu(TEXT[lang])}
      currency="USD"
      deliveryFee={250}
      storageKey="order-menu-demo"
      placeOrder={placeOrder}
    />
  )
}
