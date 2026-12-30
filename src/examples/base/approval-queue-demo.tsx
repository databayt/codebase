"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  ApprovalQueue,
  type ApprovalRequest,
  type DecisionRequest,
} from "@/registry/bases/base/blocks/approval-queue/components/approval-queue"

const TEXT = {
  en: {
    kinds: ["Time off", "Purchase", "Refund"],
    me: "You",
    people: ["Mira", "Sami", "Noor"],
    boss: "Studio lead",
    titles: ["Three days off in April", "Two drawing tablets", "Refund for a damaged print", "Paint for the back wall"],
    days: "Days",
    amount: "Amount shown",
    why: "Why",
    values: ["3", "About 240", "Family visit", "The old tablets no longer charge", "Arrived with a torn corner"],
    file: "Supplier quote",
    sent: "Sent the request",
  },
  ar: {
    kinds: ["إجازة", "شراء", "استرداد"],
    me: "أنت",
    people: ["ميرا", "سامي", "نور"],
    boss: "مسؤول المرسم",
    titles: ["إجازة ثلاثة أيام في أبريل", "لوحا رسم إلكترونيان", "استرداد ثمن لوحة تالفة", "طلاء للجدار الخلفي"],
    days: "الأيام",
    amount: "المبلغ المعروض",
    why: "السبب",
    values: ["3", "نحو 240", "زيارة عائلية", "اللوحان القديمان لا يشحنان", "وصلت بزاوية ممزقة"],
    file: "عرض المورّد",
    sent: "أرسل الطلب",
  },
}
export default function ApprovalQueueDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]

  const request = (i: number, kind: string, person: number, facts: [string, string][]): ApprovalRequest => {
    const requester = person < 0 ? { id: "me", name: t.me } : { id: `p${person}`, name: t.people[person] }
    return {
      id: `request-${i}`,
      version: 1,
      kind,
      title: t.titles[i],
      requester,
      submittedAt: `2026-03-0${i + 2}T09:30:00Z`,
      status: "pending",
      facts: facts.map(([label, value]) => ({ label, value })),
      history: [{ id: "h1", by: requester.name, action: t.sent, at: `2026-03-0${i + 2}T09:30:00Z` }],
      steps: kind === "buy" ? [{ id: "s1", by: t.boss }] : undefined,
      attachments: kind === "buy" ? [{ name: t.file, url: "/quote.pdf" }] : undefined,
    }
  }
  const requests = [
    request(0, "leave", 0, [[t.days, t.values[0]], [t.why, t.values[2]]]),
    request(1, "buy", 1, [[t.amount, t.values[1]], [t.why, t.values[3]]]),
    request(2, "refund", 2, [[t.why, t.values[4]]]),
    request(3, "buy", -1, [[t.amount, t.values[1]]]),
  ]

  // This stands in for a server action.
  async function decide({ id, version, decision, reason }: DecisionRequest) {
    await new Promise((resolve) => setTimeout(resolve, 700))
    const outcome = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : "returned"
    return {
      ok: true as const,
      request: {
        ...requests.find((r) => r.id === id)!,
        version: version + 1,
        status: outcome,
        decision: { outcome, by: t.me, at: new Date().toISOString(), reason },
      } as ApprovalRequest,
    }
  }

  return (
    <ApprovalQueue
      requests={requests}
      kinds={["leave", "buy", "refund"].map((id, i) => ({ id, name: t.kinds[i] }))}
      me="me"
      timeZone="UTC"
      onDecide={decide}
    />
  )
}
