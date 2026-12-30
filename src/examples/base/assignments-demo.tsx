"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  Assignments,
  type AssignmentTask,
  type ReturnRequest,
  type UploadRequest,
} from "@/registry/bases/base/blocks/assignments/components/assignments"

const WORDS = {
  en: {
    student: "Student view",
    teacher: "Teacher view",
    title: "A walk around the block",
    instructions: "Describe three things you noticed on a short walk. A photo is welcome.",
    rubric: ["What you noticed", "Clear writing"],
    names: ["Amal Reed", "Basim Cole", "Celia Frost"],
    work: ["A blue door, a crooked tree and the smell of bread.", "Two cats sharing one wall."],
  },
  ar: {
    student: "عرض الطالب",
    teacher: "عرض المعلم",
    title: "جولة حول الحي",
    instructions: "صف ثلاثة أشياء لاحظتها في جولة قصيرة. يمكنك إرفاق صورة.",
    rubric: ["ما لاحظته", "وضوح الكتابة"],
    names: ["أمل السالم", "باسم الحداد", "سيليا النجار"],
    work: ["باب أزرق وشجرة مائلة ورائحة خبز.", "قطتان تتقاسمان جدارًا واحدًا."],
  },
}

// These stand in for your server.
const wait = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms))
async function upload({ file, onProgress }: UploadRequest) {
  for (let step = 1; step <= 4; step++) {
    await wait(200)
    onProgress(step / 4)
  }
  return { ok: true as const, file: { id: `${Date.now()}-${file.name}`, name: file.name, size: file.size } }
}
async function saveDraft() {
  await wait()
  return { ok: true as const, version: `${Date.now()}` }
}
async function submit() {
  await wait()
  return { ok: true as const, version: `${Date.now()}`, submittedAt: "2026-03-04T10:00:00Z" }
}
async function giveBack({ returns }: ReturnRequest) {
  await wait()
  return { ok: true as const, results: returns.map((r) => ({ personId: r.personId, ok: true })) }
}

export default function AssignmentsDemo() {
  const params = useParams<{ lang?: string }>()
  const words = WORDS[params?.lang === "ar" ? "ar" : "en"]
  const [role, setRole] = React.useState<"student" | "teacher">("student")

  const task: AssignmentTask = {
    id: "walk",
    title: words.title,
    instructions: words.instructions,
    dueAt: "2026-03-05T18:00:00Z",
    maxScore: 10,
    rubric: words.rubric.map((label, i) => ({ id: `c${i}`, label, max: 5 })),
    allowLate: true,
    allowResubmit: true,
    fileTypes: ["pdf", "png", "jpg"],
  }
  const shared = { task, now: "2026-03-04T10:00:00Z", timeZone: "Etc/UTC", storageKey: "assignments-demo" }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-4">
      <div role="group" className="flex gap-2 self-start">
        {(["student", "teacher"] as const).map((value) => (
          <Button key={value} type="button" variant={role === value ? "default" : "outline"} aria-pressed={role === value} onClick={() => setRole(value)}>
            {words[value]}
          </Button>
        ))}
      </div>
      {role === "student" ? (
        <Assignments role="student" {...shared} onUpload={upload} onSaveDraft={saveDraft} onSubmit={submit} />
      ) : (
        <Assignments
          role="teacher"
          {...shared}
          people={words.names.map((name, i) => ({ id: `p${i}`, name }))}
          submissions={words.work.map((text, i) => ({
            personId: `p${i}`,
            version: "1",
            text,
            files: [{ id: `f${i}`, name: "notes.pdf", size: 24000, url: "/notes.pdf" }],
            submittedAt: "2026-03-03T12:00:00Z",
          }))}
          onReturn={giveBack}
        />
      )}
    </div>
  )
}
