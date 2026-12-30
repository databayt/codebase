"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  TaskList,
  type CreateRequest,
  type Task,
} from "@/registry/bases/base/blocks/task-list/components/task-list"

const TEXT = {
  en: {
    people: ["Mira", "Sami", "Noor"],
    titles: [
      "Order the paper for the spring cards",
      "Fix the loose shelf by the door",
      "Send the sample prints for review",
      "Water the window plants",
      "Count the ink bottles",
    ],
    note: "Check the sizes before ordering.",
  },
  ar: {
    people: ["ميرا", "سامي", "نور"],
    titles: [
      "طلب ورق بطاقات الربيع",
      "تثبيت الرف المرتخي عند الباب",
      "إرسال نماذج الطباعة للمراجعة",
      "سقي نباتات النافذة",
      "جرد علب الحبر",
    ],
    note: "تأكد من المقاسات قبل الطلب.",
  },
}
// [status, priority, person, days from today]
const SEED = [
  ["doing", "high", 0, -2],
  ["todo", "normal", 1, 0],
  ["todo", "high", 2, 4],
  ["todo", "low", -1, null],
  ["done", "normal", 1, -5],
] as const

// These stand in for server actions.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

async function create(request: CreateRequest) {
  await wait()
  return { ok: true as const, id: request.idempotencyKey }
}
async function update() {
  await wait()
  return { ok: true as const }
}

const never = () => () => {}

export default function TaskListDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  // The sample days sit around today, which only the browser knows.
  const today = React.useSyncExternalStore(never, () => new Date().toISOString().slice(0, 10), () => "")

  const tasks: Task[] = SEED.map(([status, priority, person, offset], i) => ({
    id: `task-${i}`,
    title: t.titles[i],
    description: i === 0 ? t.note : "",
    status,
    priority,
    assigneeId: person < 0 ? "" : `person-${person}`,
    due:
      offset === null || !today
        ? ""
        : new Date(Date.parse(today) + offset * 86400000).toISOString().slice(0, 10),
  }))

  return (
    <TaskList
      tasks={tasks}
      people={t.people.map((name, i) => ({ id: `person-${i}`, name }))}
      timeZone="UTC"
      onCreate={create}
      onUpdate={update}
    />
  )
}
