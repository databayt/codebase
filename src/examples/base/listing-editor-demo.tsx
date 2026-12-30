"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  ListingEditor,
  type Listing,
} from "@/registry/bases/base/blocks/listing-editor/components/listing-editor"

const TEXT = {
  en: {
    types: ["Whole home", "Private room", "Guest house"],
    amenities: ["Wireless internet", "Kitchen", "Parking", "Washer", "Air cooling", "Desk"],
    title: "Bright flat above the courtyard",
    description: "Two quiet rooms, a small balcony and morning light.",
    street: "12 Lantern Row",
    city: "Old Quarter",
    country: "Exampleland",
    photos: ["Sitting room", "Bedroom"],
  },
  ar: {
    types: ["منزل كامل", "غرفة خاصة", "بيت ضيافة"],
    amenities: ["إنترنت لاسلكي", "مطبخ", "موقف سيارة", "غسالة", "تكييف", "مكتب"],
    title: "شقة مضيئة تطل على الفناء",
    description: "غرفتان هادئتان وشرفة صغيرة وضوء الصباح.",
    street: "12 صف الفوانيس",
    city: "البلدة القديمة",
    country: "بلد المثال",
    photos: ["غرفة الجلوس", "غرفة النوم"],
  },
}

const TYPES = ["home", "room", "guest-house"]
const AMENITIES = ["wifi", "kitchen", "parking", "washer", "cooling", "desk"]

// A drawn room, so the demo needs no image files.
function picture(hue: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="hsl(${hue} 30% 84%)"/><rect y="200" width="400" height="100" fill="hsl(${hue} 22% 56%)"/><rect x="60" y="60" width="120" height="90" rx="8" fill="hsl(${hue} 45% 95%)"/><circle cx="290" cy="190" r="56" fill="hsl(${(hue + 160) % 360} 30% 48%)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

export default function ListingEditorDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const text = TEXT[lang]
  // Stands in for the database: the version moves on with every change.
  const version = React.useRef(1)

  const listing: Listing = {
    id: "l-1",
    status: "draft",
    version: 1,
    title: text.title,
    description: text.description,
    type: "home",
    street: text.street,
    city: text.city,
    region: "",
    postcode: "",
    country: text.country,
    guests: 4,
    bedrooms: 2,
    beds: 3,
    bathrooms: 1,
    amenities: ["wifi", "kitchen"],
    photos: text.photos.map((description, i) => ({ id: `p${i}`, url: picture(30 + i * 170), description })),
    price: 8000,
    weeklyDiscount: 10,
    monthlyDiscount: 25,
    minNights: 2,
    arriveAfter: "15:00",
    leaveBefore: "11:00",
    pets: false,
    smoking: false,
    parties: false,
    houseRules: "",
  }

  async function change() {
    await wait()
    return { ok: true as const, id: "l-1", version: ++version.current }
  }

  return (
    // Scrolls inside a preview of fixed height.
    <div className="h-full w-full overflow-y-auto">
      <ListingEditor
        listing={listing}
        currency="USD"
        types={TYPES.map((id, i) => ({ id, label: text.types[i] }))}
        amenities={AMENITIES.map((id, i) => ({ id, label: text.amenities[i] }))}
        save={change}
        publish={change}
        unpublish={change}
        upload={async (file) => {
          await wait()
          return { ok: true, url: URL.createObjectURL(file) }
        }}
      />
    </div>
  )
}
