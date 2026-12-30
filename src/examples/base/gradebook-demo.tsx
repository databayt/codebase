"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Gradebook,
  type Mark,
  type MarkEntry,
} from "@/registry/bases/base/blocks/gradebook/components/gradebook"

const TEXT = {
  en: {
    people: ["Lina", "Omar", "Huda", "Yusuf", "Dana"],
    assessments: ["Sketchbook", "Glaze test", "Wheel throwing", "Final piece"],
  },
  ar: {
    people: ["لينا", "عمر", "هدى", "يوسف", "دانة"],
    assessments: ["دفتر الرسم", "تجربة الطلاء", "العمل على الدولاب", "القطعة الأخيرة"],
  },
}
const SHAPE = [
  { max: 1000, weight: 20 },
  { max: 2000, weight: 20 },
  { max: 2000, weight: 20 },
  { max: 5000, weight: 40 },
]
const score = (n: number): Mark => ({ kind: "score", score: n })
// null is not marked yet
const SEED: (Mark | null)[][] = [
  [score(900), score(1750), score(1600), null],
  [score(700), { kind: "absent" }, score(1400), null],
  [score(1000), score(1900), { kind: "excused" }, score(4600)],
  [score(650), score(1200), score(1550), null],
  [null, null, null, null],
]

// Stands in for a server action.
async function save() {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return { ok: true as const }
}

export default function GradebookDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const marks: MarkEntry[] = SEED.flatMap((row, p) =>
    row.flatMap((mark, a) => (mark ? [{ personId: `p${p}`, assessmentId: `a${a}`, mark }] : []))
  )
  return (
    <Gradebook
      people={t.people.map((name, i) => ({ id: `p${i}`, name }))}
      assessments={t.assessments.map((title, i) => ({ id: `a${i}`, title, ...SHAPE[i] }))}
      marks={marks}
      onSave={save}
    />
  )
}
