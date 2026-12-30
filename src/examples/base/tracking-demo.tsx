"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Tracking,
  type ProblemRequest,
  type ReachRequest,
  type TrackingItem,
} from "@/registry/bases/base/blocks/tracking/components/tracking"

const TEXT = {
  en: {
    title: "Parcel to the north office",
    stops: ["Sorting hall", "River bridge", "North depot", "Your door"],
    steps: ["Received", "Packed", "On the road", "Handed over"],
    contact: "Delivery desk",
  },
  ar: {
    title: "طرد إلى المكتب الشمالي",
    stops: ["قاعة الفرز", "جسر النهر", "المستودع الشمالي", "عنوانك"],
    steps: ["استُلم", "غُلّف", "في الطريق", "سُلّم"],
    contact: "مكتب التوصيل",
  },
}

// These stand in for server actions.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))
const never = () => () => {}
let mounted = ""
const mountedAt = () => (mounted ||= new Date().toISOString())

export default function TrackingDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const text = TEXT[lang]
  // A real app passes the server's time. The demo takes one when it mounts.
  const serverNow = React.useSyncExternalStore(never, mountedAt, () => "2026-03-04T09:00:00.000Z")
  const address = React.useSyncExternalStore(never, () => window.location.href, () => "")
  const before = (minutes: number) => new Date(Date.parse(serverNow) - minutes * 60_000).toISOString()

  const [version, setVersion] = React.useState(1)
  const [reached, setReached] = React.useState<Record<string, string>>({})
  const [problem, setProblem] = React.useState<TrackingItem["problem"]>()

  const item: TrackingItem = {
    id: "demo",
    code: "QX-4821",
    title: text.title,
    version,
    state: "active",
    steps: text.steps.map((name, i) => ({ id: `step-${i}`, name, at: i < 3 ? before(150 - i * 50) : undefined })),
    stops: text.stops.map((name, i) => ({
      id: `stop-${i}`,
      name,
      reachedAt: reached[`stop-${i}`] ?? (i < 2 ? before(48 - i * 30) : undefined),
    })),
    eta: { from: before(-25), to: before(-55) },
    problem,
    updatedAt: reached.latest ?? before(3),
    contacts: [{ label: text.contact, href: "mailto:delivery@example.com" }],
    shareUrl: address,
  }

  const answer = (next: Partial<TrackingItem>) => ({
    ok: true as const,
    item: { ...item, ...next },
    serverNow: new Date().toISOString(),
  })

  async function onRefresh() {
    await wait()
    return answer({})
  }

  async function onReach({ stopId }: ReachRequest) {
    await wait()
    const at = new Date().toISOString()
    setVersion(version + 1)
    setReached({ ...reached, [stopId]: at, latest: at })
    return answer({
      version: version + 1,
      updatedAt: at,
      stops: item.stops.map((stop) => (stop.id === stopId ? { ...stop, reachedAt: at } : stop)),
    })
  }

  async function onProblem({ reason }: ProblemRequest) {
    await wait()
    const next = { reason, at: new Date().toISOString() }
    setVersion(version + 1)
    setProblem(next)
    return answer({ version: version + 1, problem: next })
  }

  return (
    <Tracking
      item={item}
      serverNow={serverNow}
      timeZone="Africa/Cairo"
      onRefresh={onRefresh}
      onReach={onReach}
      onProblem={onProblem}
    />
  )
}
