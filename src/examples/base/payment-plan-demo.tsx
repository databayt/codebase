"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  allocate,
  PaymentPlan,
  type PaymentRequest,
  type Plan,
  type PlanResult,
  type ScheduleRequest,
} from "@/registry/bases/base/blocks/payment-plan/components/payment-plan"

const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

// Fixed days, so the server and the browser render the same demo.
const demoPlan = (bank: string, cash: string): Plan => ({
  id: "plan-demo",
  version: 1,
  total: 120000,
  instalments: [
    { id: "1", due: "2026-01-31", amount: 30000, paid: 30000 },
    { id: "2", due: "2026-02-28", amount: 30000, paid: 10000 },
    { id: "3", due: "2031-03-31", amount: 30000, paid: 0 },
    { id: "4", due: "2031-04-30", amount: 30000, paid: 0 },
  ],
  payments: [
    { id: "p1", date: "2026-01-30", amount: 30000, method: bank, reference: "R-001" },
    { id: "p2", date: "2026-02-20", amount: 10000, method: cash },
  ],
})

export default function PaymentPlanDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  // Stands in for a database.
  const [start] = React.useState(() =>
    lang === "ar" ? demoPlan("تحويل مصرفي", "نقدًا") : demoPlan("Bank", "Cash")
  )
  const server = React.useRef(start)

  async function recordPayment(payment: PaymentRequest): Promise<PlanResult> {
    await wait()
    const plan = server.current
    const { parts, over } = allocate(plan.instalments, payment.amount, payment.instalmentId)
    if (over || JSON.stringify(parts) !== JSON.stringify(payment.shownAllocation)) {
      return { ok: false, plan }
    }
    server.current = {
      ...plan,
      version: plan.version + 1,
      instalments: plan.instalments.map((row) => ({
        ...row,
        paid: row.paid + (parts.find((part) => part.instalmentId === row.id)?.amount ?? 0),
      })),
      payments: [
        ...(plan.payments ?? []),
        { id: payment.idempotencyKey, date: payment.date, amount: payment.amount, method: payment.method, reference: payment.reference },
      ],
    }
    return { ok: true, plan: server.current }
  }

  async function saveSchedule(schedule: ScheduleRequest): Promise<PlanResult> {
    await wait()
    const plan = server.current
    if (schedule.version !== plan.version) return { ok: false, plan }
    server.current = {
      ...plan,
      version: plan.version + 1,
      instalments: schedule.instalments.map((row, i) => ({
        id: row.id ?? `${schedule.idempotencyKey}-${i}`,
        due: row.due,
        amount: row.amount,
        paid: plan.instalments.find((old) => old.id === row.id)?.paid ?? 0,
      })),
    }
    return { ok: true, plan: server.current }
  }

  return (
    <PaymentPlan
      plan={start}
      currency="USD"
      timeZone="UTC"
      payer={lang === "ar" ? "عميل تجريبي" : "Sample customer"}
      recordPayment={recordPayment}
      saveSchedule={saveSchedule}
      sendReminder={async () => {
        await wait()
        return { ok: true }
      }}
    />
  )
}
