"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  OrderQueue,
  type CancelRequest,
  type ItemRequest,
  type MoveRequest,
  type Order,
} from "@/registry/bases/base/blocks/order-queue/components/order-queue"

const TEXT = {
  en: {
    stages: ["New", "Preparing", "Ready", "Handed over"],
    items: ["Printed poster", "Linen tote", "Ceramic mug", "Notebook set", "Gift box"],
    options: ["Large", "Matte", "Blue"],
    note: "Please wrap it for a present.",
    rider: "North",
  },
  ar: {
    stages: ["جديد", "قيد التجهيز", "جاهز", "سُلِّم"],
    items: ["ملصق مطبوع", "حقيبة قماش", "كوب خزفي", "طقم دفاتر", "علبة هدايا"],
    options: ["كبير", "مطفي", "أزرق"],
    note: "غلّفوها هدية من فضلكم.",
    rider: "الشمال",
  },
}
const IDS = ["new", "preparing", "ready", "done"]
// [number, stage, kind, minutes waited, item indexes]
const SEED = [
  ["41", 0, "table", 3, [0, 2]],
  ["42", 0, "delivery", 22, [1]],
  ["39", 1, "pickup", 17, [3, 4]],
  ["40", 1, "table", 6, [2]],
  ["38", 2, "delivery", 12, [4]],
  ["37", 3, "pickup", 30, [0]],
] as const

// These stand in for server actions.
const wait = () => new Promise((resolve) => setTimeout(resolve, 700))
async function change(request: MoveRequest | ItemRequest | CancelRequest) {
  await wait()
  return { ok: true as const, version: request.version + 1 }
}

const never = () => () => {}

export default function OrderQueueDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  // A real app passes the server's time. The demo takes one when it mounts.
  const start = React.useSyncExternalStore(never, mountedAt, () => "2000-01-01T12:00:00.000Z")

  const orders: Order[] = SEED.map(([number, stage, kind, minutes, items], i) => ({
    id: `order-${number}`,
    version: 1,
    number,
    stage: IDS[stage],
    kind,
    place: kind === "table" ? "7" : kind === "delivery" ? t.rider : undefined,
    placedAt: new Date(Date.parse(start) - minutes * 60000).toISOString(),
    note: i === 1 ? t.note : undefined,
    items: items.map((item, n) => ({
      id: `${number}-${n}`,
      name: t.items[item],
      quantity: n + 1,
      options: n === 0 ? [t.options[item % 3]] : undefined,
    })),
  }))

  return (
    <OrderQueue
      orders={orders}
      stages={IDS.map((id, i) => ({ id, name: t.stages[i] }))}
      serverNow={start}
      staleAfter={3600}
      onMove={change}
      onItem={change}
      onCancel={change}
    />
  )
}

let mounted = ""
function mountedAt() {
  return (mounted ||= new Date().toISOString())
}
