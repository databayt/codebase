"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  DocumentChecklist,
  type DocumentRecord,
  type Requirement,
  type ReviewRequest,
  type SkipRequest,
  type UploadRequest,
} from "@/registry/bases/base/blocks/document-checklist/components/document-checklist"

const WORDS = {
  en: {
    owner: "My documents",
    reviewer: "Review",
    names: ["Identity card", "Proof of address", "Signed agreement", "Vehicle papers", "Recent photo"],
    hint: "A bill or letter from the last three months.",
    why: "The corner is cut off.",
  },
  ar: {
    owner: "مستنداتي",
    reviewer: "المراجعة",
    names: ["بطاقة الهوية", "إثبات العنوان", "الاتفاقية الموقعة", "أوراق المركبة", "صورة حديثة"],
    hint: "فاتورة أو رسالة من الأشهر الثلاثة الأخيرة.",
    why: "طرف الصفحة مقطوع.",
  },
}

// This stands in for your server.
const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms))

export default function DocumentChecklistDemo() {
  const params = useParams<{ lang?: string }>()
  const words = WORDS[params?.lang === "ar" ? "ar" : "en"]
  const [mode, setMode] = React.useState<"owner" | "reviewer">("owner")
  const [records, setRecords] = React.useState<DocumentRecord[]>(() => [
    { requirementId: "identity", version: 1, file: { name: "identity.pdf", size: 120000, url: "/identity.pdf" }, expiresOn: "2026-03-20", review: "accepted" },
    { requirementId: "address", version: 1, file: { name: "bill.jpg", size: 90000 }, review: "refused", reason: words.why },
    { requirementId: "agreement", version: 1, file: { name: "agreement.pdf", size: 64000 }, review: "pending" },
  ])

  const requirements: Requirement[] = ["identity", "address", "agreement", "vehicle", "photo"].map((id, i) => ({
    id,
    name: words.names[i],
    hint: id === "address" ? words.hint : undefined,
    needsExpiry: id === "identity",
    canSkip: id === "vehicle",
    required: id !== "photo",
    fileTypes: ["pdf", "png", "jpg"],
  }))

  function save(id: string, change: Partial<DocumentRecord>) {
    const record = { requirementId: id, ...change, version: (records.find((r) => r.requirementId === id)?.version ?? 0) + 1 }
    setRecords((all) => [...all.filter((r) => r.requirementId !== id), record])
    return { ok: true as const, record }
  }
  async function upload({ requirementId, file, expiresOn, onProgress, signal }: UploadRequest) {
    for (let step = 1; step <= 4; step++) {
      await wait(200)
      if (signal.aborted) return { ok: false as const }
      onProgress(step / 4)
    }
    return save(requirementId, { file: { name: file.name, size: file.size }, expiresOn, review: "pending" })
  }
  async function skip({ requirementId, reason }: SkipRequest) {
    await wait()
    return save(requirementId, reason === null ? {} : { skipped: { reason } })
  }
  async function review({ requirementId, verdict, reason }: ReviewRequest) {
    await wait()
    const record = records.find((r) => r.requirementId === requirementId)
    return save(requirementId, { ...record, review: verdict === "accept" ? "accepted" : "refused", reason })
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 p-2">
      <div role="group" className="flex gap-2 self-start px-4">
        {(["owner", "reviewer"] as const).map((value) => (
          <Button key={value} type="button" variant={mode === value ? "default" : "outline"} aria-pressed={mode === value} onClick={() => setMode(value)}>
            {words[value]}
          </Button>
        ))}
      </div>
      <DocumentChecklist
        subjectId="demo"
        mode={mode}
        requirements={requirements}
        records={records}
        now="2026-03-04T10:00:00Z"
        timeZone="Etc/UTC"
        onUpload={upload}
        onSkip={skip}
        onReview={review}
      />
    </div>
  )
}
