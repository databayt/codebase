"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Directory,
  type DirectoryEntry,
} from "@/registry/bases/base/blocks/directory/components/directory"

const TEXT = {
  en: {
    person: "Person",
    company: "Company",
    mobile: "Mobile",
    work: "Work",
    supplier: "supplier",
    member: "volunteer",
    taken: "Demo: a name starting with “no” is refused.",
    names: ["Rana Willow", "Adel Stone", "Bright Kiln Pottery", "Basma Reed", "Cedar Print House", "Yusuf Marsh"],
    note: "Brings the clay on the first week of the month.",
    address: "Third door, the old mill yard",
  },
  ar: {
    person: "فرد",
    company: "جهة",
    mobile: "محمول",
    work: "العمل",
    supplier: "مورّد",
    member: "متطوع",
    taken: "تجربة: يُرفض كل اسم يبدأ بـ «لا».",
    names: ["رنا الصفصاف", "عادل الحجر", "فخّار القمين المضيء", "بسمة القصب", "مطبعة الأرز", "يوسف الغدير"],
    note: "يُحضر الطين في أول أسبوع من الشهر.",
    address: "الباب الثالث، فناء الطاحونة القديمة",
  },
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 500))

export default function DirectoryDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database.
  const [entries, setEntries] = React.useState<DirectoryEntry[]>(() =>
    t.names.map((name, i) => {
      const company = i === 2 || i === 4
      return {
        id: `r-${i}`,
        name,
        kind: company ? "company" : "person",
        phones: [{ label: company ? t.work : t.mobile, value: `+000 55 010 0${i}` }],
        emails: [{ label: t.work, value: `contact${i + 1}@example.com` }],
        organisation: i === 0 ? t.names[2] : "",
        address: company ? t.address : "",
        tags: [company ? t.supplier : t.member],
        note: i === 2 ? t.note : "",
      }
    })
  )

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <Directory
        entries={entries}
        kinds={[
          { id: "person", label: t.person },
          { id: "company", label: t.company },
        ]}
        save={async ({ id, fields, idempotencyKey }) => {
          await pause()
          if (fields.name.toLowerCase().startsWith("no") || fields.name.startsWith("لا")) {
            return { ok: false, error: t.taken }
          }
          const entry = { ...fields, id: id ?? idempotencyKey }
          setEntries((all) =>
            all.some((e) => e.id === entry.id)
              ? all.map((e) => (e.id === entry.id ? entry : e))
              : [...all, entry]
          )
          return { ok: true, id: entry.id }
        }}
        remove={async (id) => {
          await pause()
          setEntries((all) => all.filter((e) => e.id !== id))
          return { ok: true }
        }}
      />
    </div>
  )
}
