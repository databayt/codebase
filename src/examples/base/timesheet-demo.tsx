"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Timesheet,
  type SaveRequest,
  type Sheet,
  type StartRequest,
  type StopRequest,
  type Timer,
} from "@/registry/bases/base/blocks/timesheet/components/timesheet"

const WEEK = "2026-03-01"
const KEY = "timesheet-demo-timer"

const TEXT = {
  en: {
    tasks: [["Website refresh", "Page layouts"], ["Website refresh", "Review"], ["Annual report", "Charts"], ["Office move"]],
    note: "Waiting on the final photos.",
    overlap: "Two entries cover the same afternoon.",
  },
  ar: {
    tasks: [["تحديث الموقع", "تخطيط الصفحات"], ["تحديث الموقع", "المراجعة"], ["التقرير السنوي", "الرسوم البيانية"], ["نقل المكتب"]],
    note: "بانتظار الصور النهائية.",
    overlap: "إدخالان يغطيان فترة العصر نفسها.",
  },
}

// These stand in for server actions.
const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

const never = () => () => {}
let mounted = ""
const mountedAt = () => (mounted ||= new Date().toISOString())

const storedTimer = (): Timer | null => {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "null")
  } catch {
    return null
  }
}

export default function TimesheetDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const text = TEXT[lang]
  // A real app passes the server's time. The demo takes one when it mounts.
  const serverNow = React.useSyncExternalStore(never, mountedAt, () => "2026-03-04T09:00:00.000Z")
  const [sheet, setSheet] = React.useState<Sheet>({
    weekStart: WEEK,
    version: 1,
    status: "draft",
    entries: [
      { taskId: "t1", day: "2026-03-01", minutes: 450, note: text.note },
      { taskId: "t1", day: "2026-03-02", minutes: 360 },
      { taskId: "t3", day: "2026-03-02", minutes: 210 },
      { taskId: "t3", day: "2026-03-03", minutes: 480 },
    ],
  })
  // A real app keeps the timer on its server; the demo keeps it on the device.
  const [timer, setTimer] = React.useState<Timer | null | undefined>(undefined)
  const kept = React.useSyncExternalStore(never, () => window.localStorage.getItem(KEY), () => null)
  const running = timer === undefined ? (kept ? storedTimer() : null) : timer

  function keepTimer(next: Timer | null) {
    setTimer(next)
    try {
      if (next) window.localStorage.setItem(KEY, JSON.stringify(next))
      else window.localStorage.removeItem(KEY)
    } catch {
      // Blocked storage: the timer lasts until the page closes.
    }
  }

  async function change(next: (now: Sheet) => Sheet) {
    await wait()
    const result = next({ ...sheet, version: sheet.version + 1 })
    setSheet(result)
    return { ok: true as const, sheet: result }
  }

  const onSave = (request: SaveRequest) => change((now) => ({ ...now, entries: request.entries }))
  const onSubmit = () => change((now) => ({ ...now, status: "submitted" }))

  async function onStartTimer({ taskId }: StartRequest) {
    await wait()
    const next = { taskId, startedAt: new Date().toISOString() }
    keepTimer(next)
    return { ok: true as const, timer: next }
  }

  async function onStopTimer({ taskId, startedAt }: StopRequest) {
    const minutes = Math.max(1, Math.round((Date.now() - Date.parse(startedAt)) / 60_000))
    const day = "2026-03-04"
    const result = await change((now) => {
      const old = now.entries.find((e) => e.taskId === taskId && e.day === day)
      const rest = now.entries.filter((e) => e !== old)
      return { ...now, entries: [...rest, { ...old, taskId, day, minutes: Math.min(1440, (old?.minutes ?? 0) + minutes) }] }
    })
    keepTimer(null)
    return result
  }

  return (
    <Timesheet
      sheet={sheet}
      tasks={text.tasks.map(([project, task], i) => ({ id: `t${i + 1}`, project, task }))}
      lastWeekTasks={["t1", "t2", "t3"]}
      dailyMax={600}
      warnings={[{ day: "2026-03-02", message: text.overlap }]}
      timer={running}
      serverNow={serverNow}
      onSave={onSave}
      onSubmit={onSubmit}
      onStartTimer={onStartTimer}
      onStopTimer={onStopTimer}
    />
  )
}
