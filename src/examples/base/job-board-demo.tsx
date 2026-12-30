"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { JobBoard, type ApplyRequest, type Opening, type Query } from "@/registry/bases/base/blocks/job-board/components/job-board"

const WORDS = {
  en: {
    titles: ["Front desk assistant", "Garden planner", "Evening bookkeeper", "Map illustrator"],
    groups: ["Northside Library", "Green Corner", "Harbour Workshop", "Paper Atlas"],
    places: ["Riverside", "Old Town"],
    types: ["Full time", "Part time"],
    summary: "A small team, clear tasks and a calm week.",
    description: "What you would do:\n- Welcome visitors\n- Keep the schedule tidy\n\nNo special software is needed.",
    hours: "Hours",
    hoursValue: "24 a week",
    question: "Which days can you work?",
    weekend: "Can you work on weekends?",
    status: "Received",
  },
  ar: {
    titles: ["مساعد استقبال", "منسق حدائق", "محاسب مسائي", "رسام خرائط"],
    groups: ["مكتبة الحي الشمالي", "الركن الأخضر", "ورشة الميناء", "أطلس الورق"],
    places: ["ضفة النهر", "البلدة القديمة"],
    types: ["دوام كامل", "دوام جزئي"],
    summary: "فريق صغير ومهام واضحة وأسبوع هادئ.",
    description: "ما ستقوم به:\n- استقبال الزوار\n- ترتيب جدول المواعيد\n\nلا يلزم برنامج خاص.",
    hours: "الساعات",
    hoursValue: "24 في الأسبوع",
    question: "ما الأيام التي تستطيع العمل فيها؟",
    weekend: "هل تعمل في نهاية الأسبوع؟",
    status: "تم الاستلام",
  },
}

// These stand in for your server.
const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms))
async function save({ saved }: { openingId: string; saved: boolean }) {
  await wait()
  return { ok: true as const, saved }
}
async function upload({ onProgress }: { onProgress: (fraction: number) => void }) {
  for (let step = 1; step <= 4; step++) {
    await wait(150)
    onProgress(step / 4)
  }
  return { ok: true as const, fileId: "cv-1" }
}

export default function JobBoardDemo() {
  const params = useParams<{ lang?: string }>()
  const words = WORDS[params?.lang === "ar" ? "ar" : "en"]
  const all: Opening[] = words.titles.map((title, i) => ({
    id: `o${i}`,
    title,
    organisation: words.groups[i],
    place: words.places[i % 2],
    type: i % 2 ? "part" : "full",
    remote: i === 3,
    closed: i === 2,
    summary: words.summary,
    description: words.description,
    facts: [{ label: words.hours, value: words.hoursValue }],
    questions: i ? undefined : [
      { id: "days", type: "text", label: words.question, required: true },
      { id: "weekend", type: "yesno", label: words.weekend },
    ],
  }))

  async function search({ search, place, type, remote, cursor }: Query & { cursor?: string }) {
    await wait()
    const found = all.filter(
      (o, i) =>
        (!search || `${o.title} ${o.organisation}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())) &&
        (!place || o.place === words.places[Number(place)]) &&
        (!type || o.type === type) &&
        (!remote || o.remote) &&
        (!cursor || i >= Number(cursor))
    )
    return { ok: true as const, openings: found }
  }
  async function apply({ openingId }: ApplyRequest) {
    await wait()
    const title = all.find((o) => o.id === openingId)?.title ?? ""
    return { ok: true as const, application: { id: `a-${openingId}`, openingId, title, status: words.status, sentAt: "2026-03-04T10:00:00Z" } }
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <JobBoard
        initial={{ openings: all.slice(0, 3), next: "3" }}
        places={words.places.map((name, i) => ({ id: `${i}`, name }))}
        types={[{ id: "full", name: words.types[0] }, { id: "part", name: words.types[1] }]}
        timeZone="Etc/UTC"
        onSearch={search}
        onSave={save}
        onUpload={upload}
        onApply={apply}
      />
    </div>
  )
}
