"use client"

import { useParams } from "next/navigation"

import {
  DataImport,
  type ImportField,
  type ImportResult,
} from "@/registry/bases/base/blocks/data-import/components/data-import"

const TEXT = {
  en: {
    name: "Name",
    email: "Email",
    seats: "Seats",
    badEmail: "Not an email address.",
    badSeats: "Enter a whole number.",
  },
  ar: {
    name: "الاسم",
    email: "البريد الإلكتروني",
    seats: "المقاعد",
    badEmail: "البريد الإلكتروني غير صحيح.",
    badSeats: "اكتب رقمًا صحيحًا.",
  },
}

// Stands in for a server action.
async function pretend(): Promise<ImportResult> {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { ok: true }
}

export default function DataImportDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]

  const fields: ImportField[] = [
    { key: "name", label: t.name, aliases: ["Full name", "الاسم الكامل"], required: true },
    {
      key: "email",
      label: t.email,
      aliases: ["E-mail", "Email address", "البريد", "الإيميل"],
      required: true,
      validate: (value) => (/^\S+@\S+\.\S+$/.test(value) ? null : t.badEmail),
    },
    {
      key: "seats",
      label: t.seats,
      aliases: ["Places", "العدد"],
      validate: (value) => (/^\d+$/.test(value) ? null : t.badSeats),
    },
  ]

  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <DataImport fields={fields} importRows={pretend} batchSize={2} />
    </div>
  )
}
