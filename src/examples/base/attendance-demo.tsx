"use client"

import { useParams } from "next/navigation"

import {
  Attendance,
  type AttendanceStatus,
  type HistoryRequest,
} from "@/registry/bases/base/blocks/attendance/components/attendance"

const NAMES = {
  en: ["Amal Reed", "Basim Cole", "Celia Frost", "Dalia Marsh", "Emad Stone", "Farah Lane"],
  ar: ["أمل السالم", "باسم الحداد", "سيليا النجار", "داليا الخطيب", "عماد الصياد", "فرح البنّا"],
}

// These stand in for your server.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

async function save() {
  await wait()
  return { ok: true as const, version: `${Date.now()}` }
}

async function loadHistory({ from }: HistoryRequest) {
  await wait()
  const cycle: AttendanceStatus[] = ["present", "present", "late", "present", "absent", "present", "excused"]
  const days = Array.from({ length: 20 }, (_, i) => ({
    day: `${from.slice(0, 8)}${String(i + 1).padStart(2, "0")}`,
    status: cycle[i % cycle.length],
  }))
  return { ok: true as const, days }
}

export default function AttendanceDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  return (
    <div className="mx-auto w-full max-w-2xl p-4">
      <Attendance
        groupId="morning"
        day="2026-03-04"
        people={NAMES[lang].map((name, i) => ({ id: `p${i}`, name, code: `${101 + i}` }))}
        records={[{ personId: "p0", status: "present" }]}
        version="1"
        storageKey="attendance-demo"
        onSave={save}
        loadHistory={loadHistory}
      />
    </div>
  )
}
