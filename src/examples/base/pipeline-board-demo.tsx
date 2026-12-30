"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  PipelineBoard,
  type MoveRequest,
  type MoveResult,
} from "@/registry/bases/base/blocks/pipeline-board/components/pipeline-board"

const TEXT = {
  en: {
    stages: ["To do", "Doing", "In review", "Done", "Dropped"],
    refused: "Start the work before marking it done.",
    cards: [
      ["Paint the front door", "Outside", "Weekend"],
      ["Fix the kitchen tap", "Plumbing", "Urgent"],
      ["Order new shelves", "Storage", "Order"],
      ["Clean the gutters", "Outside", "Autumn"],
      ["Replace the hall light", "Electrical", "Quick"],
      ["Plant the herb box", "Garden", "Spring"],
    ],
  },
  ar: {
    stages: ["للتنفيذ", "قيد العمل", "للمراجعة", "منجزة", "متروكة"],
    refused: "ابدأ العمل قبل أن تعدّه منجزًا.",
    cards: [
      ["دهان الباب الأمامي", "الخارج", "نهاية الأسبوع"],
      ["إصلاح صنبور المطبخ", "السباكة", "عاجل"],
      ["طلب رفوف جديدة", "التخزين", "شراء"],
      ["تنظيف المزاريب", "الخارج", "الخريف"],
      ["تغيير مصباح الممر", "الكهرباء", "سريع"],
      ["زراعة صندوق الأعشاب", "الحديقة", "الربيع"],
    ],
  },
}

const IDS = ["todo", "doing", "review", "done", "dropped"]

export default function PipelineBoardDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const [places, setPlaces] = React.useState([0, 0, 0, 1, 2, 3])

  // Stands in for a server action. It refuses to skip from "To do" to "Done".
  async function onMove({ cardId, from, to }: MoveRequest): Promise<MoveResult> {
    await new Promise((resolve) => setTimeout(resolve, 700))
    if (from === "todo" && to === "done") return { ok: false, error: t.refused }
    setPlaces((all) => all.map((place, i) => (String(i) === cardId ? IDS.indexOf(to) : place)))
    return { ok: true }
  }

  return (
    // Scrolls inside a preview of fixed height.
    <div className="h-full w-full overflow-y-auto">
      <PipelineBoard
        className="p-4"
        stages={t.stages.map((name, i) => ({
          id: IDS[i],
          name,
          reason: IDS[i] === "dropped" ? "required" : undefined,
        }))}
        cards={t.cards.map(([title, subtitle, tag], i) => ({
          id: String(i),
          stageId: IDS[places[i]],
          title,
          subtitle,
          tags: [tag],
        }))}
        onMove={onMove}
        renderDetail={(card) => <div className="text-sm">{card.subtitle}</div>}
      />
    </div>
  )
}
