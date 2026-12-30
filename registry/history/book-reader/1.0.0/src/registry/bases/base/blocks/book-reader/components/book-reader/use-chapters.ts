"use client"

import * as React from "react"

import type { BookBlock, BookChapter, ChapterResult } from "./types"

type Loaded = { blocks?: BookBlock[]; failed?: string | true }

/** Chapters asked for on demand. Every answer is filed under its own id, so a late one replaces nothing. */
export function useChapters(chapters: BookChapter[], openId: string, load?: (id: string) => Promise<ChapterResult>) {
  const [loaded, setLoaded] = React.useState<Record<string, Loaded>>({})
  const asked = React.useRef(new Set<string>())
  const loader = React.useRef(load)
  React.useEffect(() => {
    loader.current = load
  })

  const blocksOf = (chapter: BookChapter) => chapter.blocks ?? loaded[chapter.id]?.blocks
  const open = chapters.find((c) => c.id === openId)
  const needs = !!open && !open.blocks && !loaded[openId]

  React.useEffect(() => {
    if (!needs || asked.current.has(openId) || !loader.current) return
    asked.current.add(openId)
    const file = (entry: Loaded) => {
      asked.current.delete(openId)
      setLoaded((all) => ({ ...all, [openId]: entry }))
    }
    loader.current(openId).then(
      (result) => file(result.ok ? { blocks: result.blocks } : { failed: result.error ?? true }),
      () => file({ failed: true })
    )
  }, [openId, needs])

  return {
    blocksOf,
    failed: open && !open.blocks ? loaded[openId]?.failed : undefined,
    retry() {
      setLoaded((all) => {
        const next = { ...all }
        delete next[openId]
        return next
      })
    },
  }
}
