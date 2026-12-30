"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"

import type { CourseStrings } from "./dictionary"
import { mergeRanges, resumeAt, watchedShare } from "./logic"
import type { Ranges, SaveProgressRequest, VideoLesson } from "./types"

type Props = {
  lesson: VideoLesson
  position?: number
  watched: Ranges
  done: boolean
  /** The last save failed, so leaving sends it again. */
  unsaved: boolean
  completeAt: number
  saveEvery: number
  video: React.RefObject<HTMLVideoElement | null>
  onSave: (lessonId: string, data: Pick<SaveProgressRequest, "position" | "duration" | "watched" | "leaving">) => void
  onWatched: (lessonId: string) => void
  t: CourseStrings
}

/**
 * One lesson's video. Keyed by lesson id, so nothing late from the last one
 * lands here. Time counts as watched only while it advances by playing.
 */
export function LessonVideo(props: Props) {
  const { lesson, video, t } = props
  // Held still: a signed address that changes on refresh must not restart it.
  const [src, setSrc] = React.useState(lesson.src)
  const [failed, setFailed] = React.useState(false)
  const latest = React.useRef(props)
  React.useEffect(() => {
    latest.current = props
  })
  const box = React.useRef({
    watched: props.watched,
    seen: JSON.stringify(props.watched),
    /** The last moment played, and when that was. */
    last: null as { time: number; at: number } | null,
    time: 0,
    duration: 0,
    ready: false,
    sent: "",
    reported: false,
  })

  // The app's own stretches are added as they arrive.
  if (!src && lesson.src) setSrc(lesson.src)
  const theirs = JSON.stringify(props.watched)
  React.useEffect(() => {
    const now = box.current
    if (now.seen === theirs) return
    now.seen = theirs
    const next = latest.current.watched
    now.watched = next.length ? mergeRanges([...now.watched, ...next]) : []
    // Taken back by the app: it may count again.
    if (!next.length) now.reported = false
  }, [theirs])

  function save(leaving: boolean) {
    const now = box.current
    // Before the place is restored, 0 would overwrite it.
    if (!now.ready) return
    const data = {
      position: Math.floor(now.time * 10) / 10,
      duration: now.duration,
      watched: mergeRanges(now.watched),
    }
    const state = JSON.stringify(data)
    if (state === now.sent && !latest.current.unsaved) return
    now.sent = state
    latest.current.onSave(lesson.id, { ...data, leaving })
  }

  React.useEffect(() => {
    const leave = () => save(true)
    const hidden = () => document.visibilityState === "hidden" && leave()
    const every = window.setInterval(() => {
      if (video.current && !video.current.paused) save(false)
    }, latest.current.saveEvery * 1000)
    window.addEventListener("pagehide", leave)
    document.addEventListener("visibilitychange", hidden)
    return () => {
      window.clearInterval(every)
      window.removeEventListener("pagehide", leave)
      document.removeEventListener("visibilitychange", hidden)
      save(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function tick() {
    const element = video.current!
    const now = box.current
    if (!now.ready) return
    const time = element.currentTime
    now.time = time
    if (element.seeking) {
      now.last = null
      return
    }
    const at = performance.now()
    const from = now.last?.time ?? time
    // More than the clock allows is a jump. A hidden tab ticks seldom, so the step alone cannot tell.
    const most = now.last ? ((at - now.last.at) / 1000) * element.playbackRate + 0.5 : 0
    if (time > from && time - from <= most) now.watched = mergeRanges([...now.watched, [from, time]])
    now.last = { time, at }
    const { done, completeAt, onWatched } = latest.current
    if (!done && !now.reported && watchedShare(now.watched, now.duration) >= completeAt) {
      now.reported = true
      save(false)
      onWatched(lesson.id)
    }
  }

  if (!src) return <div className="bg-muted text-muted-foreground grid aspect-video place-items-center rounded-lg text-sm">{t.noVideo}</div>

  return (
    <div className="space-y-2">
      <video
        ref={video}
        src={src}
        poster={lesson.poster}
        controls
        playsInline
        preload="metadata"
        tabIndex={0}
        aria-label={lesson.title}
        className="aspect-video w-full rounded-lg bg-black"
        onLoadedMetadata={(event) => {
          const element = event.currentTarget
          const now = box.current
          now.duration = Number.isFinite(element.duration) ? element.duration : 0
          // A note may have been pressed before the video was ready.
          const at = now.time || element.currentTime || resumeAt(latest.current.position, now.duration)
          if (at) element.currentTime = at
          now.time = at
          now.ready = true
        }}
        onPlay={(event) => (box.current.last = { time: event.currentTarget.currentTime, at: performance.now() })}
        onTimeUpdate={tick}
        onSeeking={() => (box.current.last = null)}
        onSeeked={(event) => {
          box.current.last = { time: event.currentTarget.currentTime, at: performance.now() }
          box.current.time = event.currentTarget.currentTime
        }}
        onPause={() => {
          tick()
          save(false)
        }}
        onEnded={() => save(false)}
        onError={() => {
          box.current.ready = false
          setFailed(true)
        }}
      >
        {lesson.captions?.map((c) => (
          <track key={c.src} kind="captions" src={c.src} srcLang={c.lang} label={c.label} default={c.default} />
        ))}
      </video>
      {failed ? (
        <div role="alert" className="border-destructive/50 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
          <span className="text-destructive">{t.videoFailed}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setFailed(false)
              setSrc(lesson.src)
              // The effect of an unchanged address is nothing: ask the element.
              if (lesson.src === src) video.current?.load()
              video.current?.focus()
            }}
          >
            {t.retry}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
