"use client"

import { useParams } from "next/navigation"

import {
  Cashier,
  type MenuCategory,
  type SaleResult,
} from "@/registry/bases/base/blocks/cashier/components/cashier"

const TEXT = {
  en: {
    categories: ["Wraps", "Bowls", "Sides", "Drinks"],
    size: "Size",
    sizes: ["Regular", "Large"],
    extras: "Extras",
    extraNames: ["Cheese", "Avocado", "Chilli sauce"],
    items: [
      "Grilled chicken wrap",
      "Falafel wrap",
      "Rice bowl",
      "Lentil bowl",
      "Potato wedges",
      "Green salad",
      "Fresh lemonade",
      "Mint tea",
    ],
  },
  ar: {
    categories: ["اللفائف", "الأطباق", "المقبلات", "المشروبات"],
    size: "الحجم",
    sizes: ["عادي", "كبير"],
    extras: "إضافات",
    extraNames: ["جبن", "أفوكادو", "صلصة حارة"],
    items: [
      "لفافة دجاج مشوي",
      "لفافة فلافل",
      "طبق أرز",
      "طبق عدس",
      "بطاطس ودجز",
      "سلطة خضراء",
      "عصير ليمون طازج",
      "شاي بالنعناع",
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
        name: t.items[n],
        price: prices[n],
        soldOut: n === 3,
        groups: c < 2 ? groups : undefined,
      }
    }),
  }))
}

// Stands in for a server action.
async function submit(): Promise<SaleResult> {
  await new Promise((resolve) => setTimeout(resolve, 700))
  return { ok: true, reference: "A-104" }
}

export default function CashierDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"

  return (
    <Cashier
      menu={demoMenu(TEXT[lang])}
      currency="USD"
      storageKey="cashier-demo"
      submit={submit}
    />
  )
}
