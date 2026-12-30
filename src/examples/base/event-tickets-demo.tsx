"use client"

import { useParams } from "next/navigation"

import {
  EventTickets,
  type HoldResult,
  type OrderRequest,
  type OrderResult,
} from "@/registry/bases/base/blocks/event-tickets/components/event-tickets"

const TEXT = {
  en: {
    title: "An evening of open-air film",
    summary: "Short films on a big screen, with a talk afterwards.",
    venue: "The walled garden",
    address: "Old Quarter",
    types: [
      ["General", "A seat on the lawn"],
      ["Front rows", "Chairs close to the screen"],
      ["Student", "Bring your student card"],
    ],
  },
  ar: {
    title: "أمسية أفلام في الهواء الطلق",
    summary: "أفلام قصيرة على شاشة كبيرة يليها حوار.",
    venue: "الحديقة المسوّرة",
    address: "البلدة القديمة",
    types: [
      ["دخول عام", "مقعد على العشب"],
      ["الصفوف الأمامية", "كراسٍ قريبة من الشاشة"],
      ["طلاب", "أحضر بطاقتك الجامعية"],
    ],
  },
}

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 200"><rect width="500" height="200" fill="hsl(230 35% 24%)"/><rect x="150" y="40" width="200" height="100" rx="6" fill="hsl(45 60% 88%)"/><circle cx="420" cy="50" r="20" fill="hsl(45 70% 80%)"/><rect y="165" width="500" height="35" fill="hsl(150 25% 22%)"/></svg>'
)}`

const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

// Stands in for server actions.
async function hold(): Promise<HoldResult> {
  await wait()
  const now = Date.now()
  return { ok: true, holdId: "h-1", holdUntil: new Date(now + 600_000).toISOString(), now: new Date(now).toISOString() }
}

async function order(request: OrderRequest): Promise<OrderResult> {
  await wait()
  return {
    ok: true,
    orderId: "A-1042",
    tickets: request.tickets.map((ticket, i) => ({ ...ticket, id: `t${i}`, code: `A1042-${i + 1}` })),
  }
}

export default function EventTicketsDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const text = TEXT[lang]

  return (
    // Scrolls inside a preview of fixed height.
    <div className="h-full w-full overflow-y-auto">
      <EventTickets
        currency="USD"
        event={{
          id: "film-night",
          title: text.title,
          summary: text.summary,
          venue: text.venue,
          address: text.address,
          startsAt: "2030-06-14T18:30:00Z",
          endsAt: "2030-06-14T21:00:00Z",
          timeZone: "Europe/London",
          image: PICTURE,
        }}
        tickets={text.types.map(([name, description], i) => ({
          id: String(i),
          name,
          description,
          price: [1200, 2500, 0][i],
          limit: [6, 4, 2][i],
          left: [80, 3, 0][i],
        }))}
        hold={hold}
        order={order}
      />
    </div>
  )
}
