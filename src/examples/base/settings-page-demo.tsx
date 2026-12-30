"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  SettingsPage,
  type SettingsValue,
} from "@/registry/bases/base/blocks/settings-page/components/settings-page"

const TEXT = {
  en: {
    studio: "Studio",
    studioAbout: "How your studio appears to visitors.",
    name: "Studio name",
    start: "Juniper Print Studio",
    about: "About",
    seats: "Places per class",
    look: "Look",
    logo: "Mark",
    accent: "Accent",
    tones: ["Amber", "Teal", "Violet", "Rose"],
    bookings: "Bookings",
    open: "Accept bookings",
    day: "Week starts on",
    days: ["Sunday", "Monday", "Saturday"],
    code: "Booking code",
    codeWhy: "Only the owner can change this.",
    taken: "That name is taken. (Demo: “Taken”.)",
    clear: "Cancel all classes",
    clearAbout: "Every coming class is cancelled.",
    phrase: "cancel all",
  },
  ar: {
    studio: "المرسم",
    studioAbout: "كيف يظهر مرسمك للزوار.",
    name: "اسم المرسم",
    start: "مرسم العرعر للطباعة",
    about: "نبذة",
    seats: "المقاعد في كل حصة",
    look: "المظهر",
    logo: "الشعار",
    accent: "اللون المميّز",
    tones: ["كهرماني", "فيروزي", "بنفسجي", "وردي"],
    bookings: "الحجوزات",
    open: "استقبال الحجوزات",
    day: "بداية الأسبوع",
    days: ["الأحد", "الاثنين", "السبت"],
    code: "رمز الحجز",
    codeWhy: "لا يغيّره إلا المالك.",
    taken: "هذا الاسم مأخوذ. (تجربة: «مأخوذ».)",
    clear: "إلغاء كل الحصص",
    clearAbout: "تُلغى كل الحصص القادمة.",
    phrase: "إلغاء الكل",
  },
}

const TONES = ["oklch(0.75 0.15 70)", "oklch(0.65 0.11 190)", "oklch(0.55 0.2 300)", "oklch(0.65 0.2 15)"]
const DAYS = ["sun", "mon", "sat"]
const pause = () => new Promise((resolve) => setTimeout(resolve, 600))

export default function SettingsPageDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database.
  const [values, setValues] = React.useState<Record<string, SettingsValue>>(() => ({
    name: t.start,
    about: "",
    seats: 8,
    mark: null,
    accent: TONES[1],
    open: true,
    day: "sun",
    code: "JPS-204",
  }))

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <SettingsPage
        values={values}
        sections={[
          {
            id: "studio",
            title: t.studio,
            description: t.studioAbout,
            fields: [
              { id: "name", type: "text", label: t.name, required: true, maxLength: 80 },
              { id: "about", type: "textarea", label: t.about, maxLength: 400 },
              { id: "seats", type: "number", label: t.seats, min: 1, max: 40 },
              { id: "code", type: "text", label: t.code, readOnly: t.codeWhy },
            ],
          },
          {
            id: "look",
            title: t.look,
            fields: [
              {
                id: "mark",
                type: "image",
                label: t.logo,
                // Kept in the page: a real upload answers with the stored file's address.
                upload: async (file) => {
                  await pause()
                  return new Promise((resolve) => {
                    const reader = new FileReader()
                    reader.onload = () => resolve({ ok: true, url: String(reader.result) })
                    reader.onerror = () => resolve({ ok: false })
                    reader.readAsDataURL(file)
                  })
                },
              },
              {
                id: "accent",
                type: "color",
                label: t.accent,
                options: TONES.map((value, i) => ({ value, label: t.tones[i] })),
              },
            ],
          },
          {
            id: "bookings",
            title: t.bookings,
            fields: [
              { id: "open", type: "switch", label: t.open },
              {
                id: "day",
                type: "choice",
                label: t.day,
                options: DAYS.map((value, i) => ({ value, label: t.days[i] })),
              },
            ],
          },
        ]}
        save={async ({ changes }) => {
          await pause()
          if (changes.name === "Taken" || changes.name === "مأخوذ") {
            return { ok: false, errors: { name: t.taken } }
          }
          setValues((now) => ({ ...now, ...changes }))
          return { ok: true }
        }}
        danger={[
          {
            id: "clear",
            label: t.clear,
            description: t.clearAbout,
            phrase: t.phrase,
            run: async () => {
              await pause()
              return { ok: true }
            },
          },
        ]}
      />
    </div>
  )
}
