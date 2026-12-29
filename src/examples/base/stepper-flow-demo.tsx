"use client"

import { useParams } from "next/navigation"

import { StepperFlow } from "@/components/atom/stepper-flow"

export default function StepperFlowDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <StepperFlow
      className="w-full max-w-sm"
      labels={ar ? { done: "تم", current: "قيد التنفيذ", upcoming: "قادم", blocked: "متوقف" } : undefined}
      steps={[
        { status: "done", title: ar ? "استلام الطلب" : "Order received", description: ar ? "١ يونيو" : "June 1" },
        { status: "current", title: ar ? "التجهيز" : "Preparing", description: ar ? "يستغرق يومين" : "Takes two days" },
        { status: "blocked", title: ar ? "تأكيد العنوان" : "Confirm address", description: ar ? "نحتاج رقم الشارع" : "Street number is missing" },
        { status: "upcoming", title: ar ? "التوصيل" : "Delivery" },
      ]}
    />
  )
}
