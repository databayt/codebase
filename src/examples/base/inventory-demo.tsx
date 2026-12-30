"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Inventory,
  type RecordResult,
  type StockChange,
  type StockEntry,
  type StockItem,
} from "@/registry/bases/base/blocks/inventory/components/inventory"

const TEXT = {
  en: {
    places: ["Back room", "Front shelf"],
    items: [
      ["Printer paper", "reams"],
      ["Packing tape", "rolls"],
      ["Coffee beans", "kg"],
      ["Hand soap", "litres"],
      ["Paper cups", "boxes"],
      ["Batteries", "packs"],
    ],
    person: "Demo user",
  },
  ar: {
    places: ["المستودع الخلفي", "الرف الأمامي"],
    items: [
      ["ورق طباعة", "رزمة"],
      ["شريط تغليف", "لفة"],
      ["حبوب القهوة", "كغ"],
      ["صابون يدين", "لتر"],
      ["أكواب ورقية", "صندوق"],
      ["بطاريات", "علبة"],
    ],
    person: "مستخدم تجريبي",
  },
}

const LEVELS: Record<string, number>[] = [
  { back: 24000, front: 4000 },
  { back: 3000, front: 1000 },
  { back: 6250, front: 750 },
  { back: 0, front: 0 },
  { back: 12000 },
  { front: 5000 },
]

export default function InventoryDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  const items: StockItem[] = LEVELS.map((levels, i) => ({
    id: `item-${i}`,
    name: t.items[i][0],
    unit: t.items[i][1],
    lowAt: 5000,
    version: 1,
    levels,
    codes: [`10${i}`],
  }))

  // Stands in for a database: the only place where new amounts are worked out.
  const server = React.useRef({
    state: {} as Record<string, { levels: Record<string, number>; version: number }>,
    history: {} as Record<string, StockEntry[]>,
  })

  async function record(change: StockChange): Promise<RecordResult> {
    await new Promise((resolve) => setTimeout(resolve, 500))
    const { itemId, placeId, quantity } = change
    const now = server.current.state[itemId] ?? {
      levels: items.find((item) => item.id === itemId)!.levels,
      version: 1,
    }
    const levels = { ...now.levels }
    const here = levels[placeId] ?? 0
    if (change.type === "counted" && here !== change.startedFrom) return { ok: false, item: now }
    levels[placeId] =
      change.type === "counted" ? quantity : here + (change.type === "received" ? quantity : -quantity)
    if (levels[placeId] < 0) return { ok: false, item: now }
    if (change.type === "moved") levels[change.toPlaceId] = (levels[change.toPlaceId] ?? 0) + quantity
    const item = { levels, version: now.version + 1 }
    server.current.state[itemId] = item
    server.current.history[itemId] = [
      {
        id: change.idempotencyKey,
        type: change.type,
        quantity,
        placeId,
        toPlaceId: change.type === "moved" ? change.toPlaceId : undefined,
        at: new Date().toISOString(),
        by: t.person,
        reason: change.reason,
        note: change.note,
      },
      ...(server.current.history[itemId] ?? []),
    ]
    return { ok: true, item }
  }

  return (
    <Inventory
      items={items}
      places={[
        { id: "back", name: t.places[0] },
        { id: "front", name: t.places[1] },
      ]}
      record={record}
      loadHistory={async (id) => ({ ok: true, entries: server.current.history[id] ?? [] })}
      timeZone="UTC"
    />
  )
}
