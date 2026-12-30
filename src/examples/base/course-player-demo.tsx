"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  CoursePlayer,
  type Course,
  type CourseNote,
} from "@/registry/bases/base/blocks/course-player/components/course-player"

const TEXT = {
  en: {
    title: "Baking a first loaf",
    parts: ["Before you start", "The dough"],
    lessons: ["What goes into bread", "Weighing and mixing", "Kneading", "Baking day"],
    body: ["Flour, water, salt and yeast are enough for a good loaf.", "Weigh them. Cups give a different loaf every time."],
    locked: "Opens after you finish Kneading.",
    sheet: "shopping-list.txt",
    list: "Flour\nWater\nSalt\nYeast\n",
    caption: "This tone stands in for the lesson video.",
    english: "English",
    note: "Weigh the water too.",
  },
  ar: {
    title: "رغيفك الأول",
    parts: ["قبل أن تبدأ", "العجين"],
    lessons: ["مكوّنات الخبز", "الوزن والخلط", "العجن", "يوم الخَبز"],
    body: ["الدقيق والماء والملح والخميرة تكفي لرغيف طيّب.", "زِنها بالميزان، فالأكواب تعطيك رغيفًا مختلفًا كل مرة."],
    locked: "يُفتح بعد أن تنهي درس العجن.",
    sheet: "قائمة-المشتريات.txt",
    list: "دقيق\nماء\nملح\nخميرة\n",
    caption: "هذه النغمة تقوم مقام فيديو الدرس.",
    english: "العربية",
    note: "زِن الماء أيضًا.",
  },
}

/** A quiet tone as a WAV file: something to play without any network. */
function tone(seconds: number) {
  const rate = 8000
  const data = new DataView(new ArrayBuffer(44 + seconds * rate))
  const text = (at: number, value: string) => [...value].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)))
  text(0, "RIFF")
  data.setUint32(4, 36 + seconds * rate, true)
  text(8, "WAVEfmt ")
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 1, true)
  data.setUint32(24, rate, true)
  data.setUint32(28, rate, true)
  data.setUint16(32, 1, true)
  data.setUint16(34, 8, true)
  text(36, "data")
  data.setUint32(40, seconds * rate, true)
  for (let i = 0; i < seconds * rate; i++) data.setUint8(44 + i, 128 + Math.round(8 * Math.sin(i / 6)))
  return URL.createObjectURL(new Blob([data.buffer], { type: "audio/wav" }))
}

// These stand in for your server.
const wait = () => new Promise((resolve) => setTimeout(resolve, 500))
const ok = async () => {
  await wait()
  return { ok: true as const }
}

export default function CoursePlayerDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  const [files, setFiles] = React.useState({ video: "", captions: "", sheet: "" })
  const count = React.useRef(0)

  React.useEffect(() => {
    let made: string[] = []
    const timer = window.setTimeout(() => {
      const vtt = `WEBVTT\n\n00:00.000 --> 00:40.000\n${t.caption}\n`
      const next = {
        video: tone(40),
        captions: URL.createObjectURL(new Blob([vtt], { type: "text/vtt" })),
        sheet: URL.createObjectURL(new Blob([t.list], { type: "text/plain" })),
      }
      made = Object.values(next)
      setFiles(next)
    }, 0)
    return () => {
      window.clearTimeout(timer)
      made.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [t])

  const course: Course = {
    id: `bread-${lang}`,
    title: t.title,
    sections: [
      {
        id: "s1",
        title: t.parts[0],
        lessons: [
          { id: "l1", type: "text", title: t.lessons[0], body: t.body, attachments: [{ name: t.sheet, href: files.sheet }] },
          {
            id: "l2",
            type: "video",
            title: t.lessons[1],
            duration: 40,
            src: files.video,
            captions: files.captions ? [{ src: files.captions, lang, label: t.english, default: true }] : [],
          },
        ],
      },
      {
        id: "s2",
        title: t.parts[1],
        lessons: [
          { id: "l3", type: "video", title: t.lessons[2], duration: 40, src: files.video },
          { id: "l4", type: "video", title: t.lessons[3], duration: 40, src: files.video, locked: t.locked },
        ],
      },
    ],
  }
  const notes: CourseNote[] = [{ id: "n0", lessonId: "l2", at: 12, text: t.note }]

  return (
    <CoursePlayer
      course={course}
      progress={{ l1: { done: true } }}
      notes={notes}
      onSaveProgress={ok}
      onComplete={ok}
      onDeleteNote={ok}
      onAddNote={async () => {
        await wait()
        return { ok: true, id: `n${++count.current}` }
      }}
    />
  )
}
