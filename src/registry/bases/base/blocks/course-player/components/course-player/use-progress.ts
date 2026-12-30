"use client"

import * as React from "react"

import { mergeRanges } from "./logic"
import type {
  Answer,
  CompleteRequest,
  CourseProgress,
  LessonProgress,
  Ranges,
  SaveProgressRequest,
} from "./types"

type Options = {
  courseId: string
  progress: CourseProgress
  onSaveProgress: (request: SaveProgressRequest) => Promise<Answer>
  onComplete: (request: CompleteRequest) => Promise<Answer>
}

type Local = { position?: number; watched: Ranges; done: boolean; seen?: LessonProgress; had: string }
export type Completion = { busy: boolean; failed: boolean; error?: string; by: CompleteRequest["by"] }

/**
 * What the app said, plus what happened here since. The app taking something
 * back (an entry removed, a lesson reopened) wins; an older echo changes nothing.
 */
export function useProgress({ courseId, progress, onSaveProgress, onComplete }: Options) {
  const [local, setLocal] = React.useState<Record<string, Local>>({})
  const [completion, setCompletion] = React.useState<Record<string, Completion>>({})
  const [unsaved, setUnsaved] = React.useState<ReadonlySet<string>>(new Set())
  const latest = React.useRef({ onSaveProgress, onComplete, courseId })
  React.useEffect(() => {
    latest.current = { onSaveProgress, onComplete, courseId }
  })
  /** One save at a time per lesson; the newest waiting one replaces the rest. */
  const queue = React.useRef(new Map<string, { next?: SaveProgressRequest }>())
  const completing = React.useRef(new Set<string>())

  const changed = Object.entries(local).filter(([id, l]) => l.had !== JSON.stringify(progress[id] ?? null))
  if (changed.length) {
    const next = { ...local }
    for (const [id, mine] of changed) {
      const theirs = progress[id]
      const reset = (mine.seen && !theirs) || (mine.seen?.done && !theirs?.done)
      if (reset) delete next[id]
      else {
        next[id] = {
          ...mine,
          watched: mergeRanges([...mine.watched, ...(theirs?.watched ?? [])]),
          seen: theirs,
          had: JSON.stringify(theirs ?? null),
        }
      }
    }
    setLocal(next)
  }

  function view(id: string): Required<Pick<LessonProgress, "done" | "watched">> & { position?: number } {
    const theirs = progress[id]
    const mine = local[id]
    return {
      done: !!theirs?.done || !!mine?.done,
      position: mine?.position ?? theirs?.position,
      watched: mine?.watched ?? mergeRanges(theirs?.watched),
    }
  }

  function remember(id: string, change: Partial<Local>) {
    setLocal((all) => {
      const theirs = progress[id]
      const mine = all[id] ?? {
        watched: mergeRanges(theirs?.watched),
        done: false,
        seen: theirs,
        had: JSON.stringify(theirs ?? null),
      }
      return { ...all, [id]: { ...mine, ...change } }
    })
  }

  const mark = (id: string, failed: boolean) =>
    setUnsaved((all) => {
      if (all.has(id) === failed) return all
      const next = new Set(all)
      if (failed) next.add(id)
      else next.delete(id)
      return next
    })

  async function send(request: SaveProgressRequest) {
    let result: Answer
    try {
      result = await latest.current.onSaveProgress(request)
    } catch {
      result = { ok: false }
    }
    mark(request.lessonId, !result.ok)
    return result.ok
  }

  async function save(lessonId: string, data: Pick<SaveProgressRequest, "position" | "duration" | "watched" | "leaving">) {
    remember(lessonId, { position: data.position, watched: data.watched })
    const request = { courseId: latest.current.courseId, lessonId, ...data }
    // Leaving cannot wait in line: the page may be gone by then.
    if (data.leaving) return send(request)
    const running = queue.current.get(lessonId)
    if (running) {
      running.next = request
      return
    }
    const slot: { next?: SaveProgressRequest } = {}
    queue.current.set(lessonId, slot)
    let turn: SaveProgressRequest | undefined = request
    while (turn) {
      await send(turn)
      turn = slot.next
      slot.next = undefined
    }
    queue.current.delete(lessonId)
  }

  async function complete(lessonId: string, by: CompleteRequest["by"]) {
    if (completing.current.has(lessonId) || view(lessonId).done) return
    completing.current.add(lessonId)
    setCompletion((all) => ({ ...all, [lessonId]: { busy: true, failed: false, by } }))
    let result: Answer
    try {
      result = await latest.current.onComplete({ courseId: latest.current.courseId, lessonId, by })
    } catch {
      result = { ok: false }
    }
    completing.current.delete(lessonId)
    if (result.ok) remember(lessonId, { done: true })
    const error = result.ok ? undefined : result.error
    setCompletion((all) => ({ ...all, [lessonId]: { busy: false, failed: !result.ok, error, by } }))
  }

  return { view, save, complete, completion, unsaved }
}
