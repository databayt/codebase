"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

import { clock, cueAt, type AudioCue } from "./logic"

/** Lines that follow the sound. Scrolls its own box only, and waits while you read elsewhere. */
export function Transcript({
  cues,
  time,
  label,
  onJump,
}: {
  cues: AudioCue[]
  time: number
  label: string
  onJump: (seconds: number) => void
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const touched = React.useRef(0)
  const active = cueAt(cues, time)

  React.useEffect(() => {
    const list = box.current
    const line = list?.querySelector<HTMLElement>(`[data-cue="${active}"]`)
    if (!list || !line || Date.now() - touched.current < 4000) return
    const top = line.getBoundingClientRect().top - list.getBoundingClientRect().top
    list.scrollTop += top - (list.clientHeight - line.offsetHeight) / 2
  }, [active])

  const hold = () => (touched.current = Date.now())

  return (
    <div
      ref={box}
      role="region"
      aria-label={label}
      tabIndex={0}
      onWheel={hold}
      onTouchMove={hold}
      onKeyDown={hold}
      className="focus-visible:ring-ring max-h-64 overflow-y-auto rounded-lg border p-1 outline-none focus-visible:ring-2"
    >
      {cues.map((cue, i) => (
        <button
          key={`${cue.start}-${i}`}
          type="button"
          data-cue={i}
          aria-current={i === active ? "true" : undefined}
          onClick={() => {
            touched.current = 0
            onJump(cue.start)
          }}
          className={cn(
            "hover:bg-muted focus-visible:ring-ring flex w-full gap-3 rounded-md p-2 text-start text-sm outline-none focus-visible:ring-2",
            i === active ? "bg-muted text-foreground font-medium" : "text-muted-foreground"
          )}
        >
          <span dir="ltr" className="shrink-0 pt-0.5 text-xs tabular-nums">
            {clock(cue.start)}
          </span>
          <span dir="auto" className="min-w-0 flex-1">
            {cue.speaker ? <span className="font-semibold">{cue.speaker}: </span> : null}
            {cue.text}
          </span>
        </button>
      ))}
    </div>
  )
}
