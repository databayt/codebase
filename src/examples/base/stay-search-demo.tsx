"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  StaySearch,
  type Stay,
  type StayQuery,
  type StaySearchRequest,
  type StaySearchResult,
} from "@/registry/bases/base/blocks/stay-search/components/stay-search"

const TEXT = {
  en: {
    names: ["Courtyard flat", "Loft with tall windows", "Garden cottage", "Rooftop studio", "Stone house", "Corner apartment", "Cabin by the reeds", "Quiet upper floor", "Family terrace house"],
    areas: ["Old Quarter", "Harbour Side", "Orchard Hill"],
    types: ["Whole home", "Private room", "Guest house"],
    amenities: ["Wireless internet", "Kitchen", "Parking", "Air cooling"],
    map: "A map of your choice goes here.",
  },
  ar: {
    names: ["شقة بفناء داخلي", "علّية بنوافذ عالية", "كوخ وسط حديقة", "استوديو على السطح", "بيت حجري", "شقة على الزاوية", "مقصورة قرب الماء", "طابق علوي هادئ", "منزل عائلي بشرفة"],
    areas: ["البلدة القديمة", "جانب الميناء", "تلة البساتين"],
    types: ["منزل كامل", "غرفة خاصة", "بيت ضيافة"],
    amenities: ["إنترنت لاسلكي", "مطبخ", "موقف سيارة", "تكييف"],
    map: "هنا تضع الخريطة التي تختارها.",
  },
}

// A drawn room, so the demo needs no image files.
function picture(seed: number) {
  const hue = (seed * 47) % 360
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="hsl(${hue} 30% 82%)"/><rect y="210" width="400" height="90" fill="hsl(${hue} 22% 58%)"/><rect x="${40 + (seed % 4) * 30}" y="50" width="90" height="110" rx="45" fill="hsl(${hue} 45% 94%)"/><rect x="210" y="160" width="140" height="70" rx="12" fill="hsl(${(hue + 150) % 360} 28% 46%)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const TYPES = ["home", "room", "guest-house"]
const AMENITIES = ["wifi", "kitchen", "parking", "cooling"]

const PLACES = Array.from({ length: 9 }, (_, i) => ({
  id: `p${i}`,
  price: [6200, 9800, 7400, 5300, 14500, 8800, 4600, 6900, 12000][i],
  rating: [4.8, 4.6, 4.9, 4.3, 4.7, 4.5, 4.9, 4.4, 4.2][i],
  bedrooms: (i % 3) + 1,
  maxGuests: (i % 3) * 2 + 2,
  type: TYPES[i % 3],
  amenities: AMENITIES.filter((_, a) => (i + a) % 3 !== 0),
  area: Math.floor(i / 3),
}))

// Stands in for a server action.
async function find(request: StaySearchRequest, lang: "en" | "ar"): Promise<StaySearchResult> {
  await new Promise((resolve) => setTimeout(resolve, 500))
  const text = TEXT[lang]
  const where = request.where.toLowerCase()
  const found = PLACES.filter(
    (p) =>
      text.areas[p.area].toLowerCase().includes(where) &&
      p.maxGuests >= request.guests &&
      p.bedrooms >= request.bedrooms &&
      p.price >= (request.priceMin ?? 0) &&
      p.price <= (request.priceMax ?? Infinity) &&
      (!request.types.length || request.types.includes(p.type)) &&
      request.amenities.every((a) => p.amenities.includes(a))
  ).sort((a, b) =>
    request.sort === "priceLow"
      ? a.price - b.price
      : request.sort === "priceHigh"
        ? b.price - a.price
        : request.sort === "rating"
          ? b.rating - a.rating
          : 0
  )
  const from = Number(request.cursor ?? 0)
  const stays: Stay[] = found.slice(from, from + 6).map((p) => {
    const n = Number(p.id.slice(1))
    return { ...p, title: text.names[n], area: text.areas[p.area], photos: [picture(n + 1), picture(n + 5)] }
  })
  return { ok: true, stays, total: found.length, nextCursor: from + 6 < found.length ? String(from + 6) : null }
}

export default function StaySearchDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const text = TEXT[lang]
  const [query, setQuery] = React.useState<Partial<StayQuery>>({ guests: 2 })
  const [saved, setSaved] = React.useState<string[]>(["p2"])

  return (
    // Scrolls inside a preview of fixed height.
    <div className="h-full w-full overflow-y-auto">
      <StaySearch
        value={query}
        onChange={setQuery}
        search={(request) => find(request, lang)}
        currency="USD"
        types={TYPES.map((id, i) => ({ id, label: text.types[i] }))}
        amenities={AMENITIES.map((id, i) => ({ id, label: text.amenities[i] }))}
        saved={saved}
        onSave={async (id, on) => {
          await new Promise((resolve) => setTimeout(resolve, 400))
          setSaved((now) => (on ? [...now, id] : now.filter((x) => x !== id)))
          return { ok: true }
        }}
        onSelect={() => {}}
        renderMap={({ stays, activeId, onActive }) => (
          <div className="rounded-xl border bg-muted p-3 text-sm">
            <div className="mb-3 text-muted-foreground">{text.map}</div>
            <div className="flex flex-wrap gap-2">
              {stays.map((stay) => (
                <button
                  key={stay.id}
                  type="button"
                  onMouseEnter={() => onActive(stay.id)}
                  onFocus={() => onActive(stay.id)}
                  aria-pressed={stay.id === activeId}
                  className="min-h-9 rounded-full border bg-card px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {stay.title}
                </button>
              ))}
            </div>
          </div>
        )}
      />
    </div>
  )
}
