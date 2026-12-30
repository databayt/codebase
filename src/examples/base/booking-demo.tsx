"use client"

import { useParams } from "next/navigation"

import {
  Booking,
  type ConfirmResult,
  type SlotQuery,
  type SlotsResult,
} from "@/registry/bases/base/blocks/booking/components/booking"

const TEXT = {
  en: [
    ["Quick check", "Brakes, tyres and chain"],
    ["Tune-up", "Adjust, clean and oil"],
    ["Full service", "Strip, clean and rebuild"],
  ],
  ar: [
    ["فحص سريع", "المكابح والإطارات والسلسلة"],
    ["ضبط الدراجة", "تعديل وتنظيف وتزييت"],
    ["صيانة شاملة", "فك وتنظيف وإعادة تركيب"],
  ],
}

const MINUTES = [20, 45, 90]
const PRICES = [1000, 2500, 6000]
const HOUR = 3_600_000

// Stands in for a server action: a few free times between 9 and 17.
async function loadSlots({ resourceId, from, day }: SlotQuery): Promise<SlotsResult> {
  await new Promise((resolve) => setTimeout(resolve, 500))
  const length = MINUTES[Number(resourceId)] * 60_000
  const skip = Number(day.slice(-1)) % 4
  const slots = [9, 10, 11, 12, 13, 14, 15, 16]
    .filter((hour) => hour % 4 !== skip)
    .map((hour) => {
      const start = Date.parse(from) + hour * HOUR
      return {
        start: new Date(start).toISOString(),
        end: new Date(start + length).toISOString(),
      }
    })
  return { ok: true, slots }
}

async function confirm(): Promise<ConfirmResult> {
  await new Promise((resolve) => setTimeout(resolve, 700))
  return { ok: true, reference: "B-204" }
}

export default function BookingDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"

  return (
    // Scrolls inside a preview of fixed height.
    <div className="h-full w-full overflow-y-auto">
      <Booking
        resources={TEXT[lang].map(([name, description], i) => ({
          id: String(i),
          name,
          description,
          price: PRICES[i],
        }))}
        currency="USD"
        timeZone="Europe/London"
        isDayOpen={(day) => new Date(`${day}T12:00:00Z`).getUTCDay() !== 0}
        loadSlots={loadSlots}
        confirm={confirm}
      />
    </div>
  )
}
