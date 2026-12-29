"use client"

import { useParams } from "next/navigation"

import { KpiCard } from "@/components/atom/kpi-card"

export default function KpiCardDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const hint = ar ? "عن الشهر الماضي" : "from last month"

  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-3">
      <KpiCard label={ar ? "الإيرادات" : "Revenue"} value="$45,231" change="+20%" trend="up" hint={hint} />
      <KpiCard label={ar ? "الطلبات" : "Orders"} value="1,204" change="-4%" trend="down" hint={hint} />
      <KpiCard label={ar ? "العملاء" : "Customers"} value="312" hint={ar ? "نشطون الآن" : "active now"} />
    </div>
  )
}
