"use client"

import { useParams } from "next/navigation"

import { Timetable } from "@/registry/bases/base/blocks/timetable/components/timetable"

const WORDS = {
  en: {
    periods: ["First", "Second", "Break", "Third", "Fourth"],
    groups: ["Group North", "Group South"],
    teachers: ["Ms. Reed", "Mr. Cole", "Ms. Frost"],
    rooms: ["Room 1", "Room 2", "Workshop"],
    subjects: ["Mathematics", "Science", "Drawing", "Writing", "Music"],
  },
  ar: {
    periods: ["الأولى", "الثانية", "الاستراحة", "الثالثة", "الرابعة"],
    groups: ["مجموعة الشمال", "مجموعة الجنوب"],
    teachers: ["أ. أمل", "أ. باسم", "أ. داليا"],
    rooms: ["القاعة ١", "القاعة ٢", "المشغل"],
    subjects: ["الرياضيات", "العلوم", "الرسم", "التعبير", "الموسيقى"],
  },
}
const HOURS = [["08:00", "08:45"], ["08:50", "09:35"], ["09:35", "10:00"], ["10:00", "10:45"], ["10:50", "11:35"]]

// These stand in for your server.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))
const change = async () => {
  await wait()
  return { ok: true as const }
}
const place = async () => {
  await wait()
  return { ok: true as const, id: `l${Date.now()}` }
}

export default function TimetableDemo() {
  const params = useParams<{ lang?: string }>()
  const words = WORDS[params?.lang === "ar" ? "ar" : "en"]
  const named = (names: string[], prefix: string) => names.map((name, i) => ({ id: `${prefix}${i}`, name }))

  const lessons = [0, 1, 2, 3, 4].flatMap((day) =>
    ["p0", "p1", "p3"].map((periodId, slot) => {
      const n = (day + slot) % words.subjects.length
      return {
        id: `${day}-${periodId}`,
        day,
        periodId,
        subject: words.subjects[n],
        groupId: `g${(day + slot) % 2}`,
        teacherId: `t${n % 3}`,
        roomId: `r${n % 3}`,
      }
    })
  )

  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <Timetable
        periods={words.periods.map((name, i) => ({ id: `p${i}`, name, start: HOURS[i][0], end: HOURS[i][1], isBreak: i === 2 }))}
        lessons={lessons}
        groups={named(words.groups, "g")}
        teachers={named(words.teachers, "t")}
        rooms={named(words.rooms, "r")}
        firstDay={0}
        workingDays={[0, 1, 2, 3, 4]}
        now="2026-03-02T09:10:00Z"
        timeZone="Etc/UTC"
        onPlace={place}
        onUpdate={change}
        onRemove={change}
      />
    </div>
  )
}
