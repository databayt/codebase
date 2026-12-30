"use client"

import * as React from "react"

import { settle } from "./logic"
import type { Comment, FeedActions, Post } from "./types"

type Page = { request: string; posts: Post[]; cursor?: string; error?: string | true }

/** A later page or a fresh answer must not list a post twice. */
export function addUnique(posts: Post[], more: Post[]) {
  const held = new Set(posts.map((p) => p.id))
  return [...posts, ...more.filter((p) => !held.has(p.id))]
}

/**
 * The list, its pages and the reactions.
 *
 * - An answer for a topic already left is dropped.
 * - One reaction call per post at a time; the last click is what gets sent next.
 * - The count shown settles on the server's number.
 */
export function useFeed(actions: FeedActions, topicId: string | undefined) {
  const [attempt, setAttempt] = React.useState(0)
  const request = `${topicId ?? ""}|${attempt}`
  const [page, setPage] = React.useState<Page>({ request: "", posts: [] })
  const [more, setMore] = React.useState<"busy" | "failed" | null>(null)
  const [wanted, setWanted] = React.useState<Record<string, boolean>>({})
  const [reactFailed, setReactFailed] = React.useState<Record<string, string | true>>({})
  // One object per load, so an older answer for the same topic is told apart.
  const current = React.useRef<object | null>(null)
  const paging = React.useRef<object | null>(null)
  const want = React.useRef(new Map<string, boolean>())
  const load = React.useRef(actions.load)

  React.useEffect(() => {
    load.current = actions.load
  })

  React.useEffect(() => {
    const run = {}
    current.current = run
    void settle(() => load.current({ topicId })).then((result) => {
      if (current.current !== run) return
      setMore(null)
      setPage(
        result.ok
          ? { request, posts: result.posts, cursor: result.nextCursor }
          : { request, posts: [], error: result.error ?? true }
      )
    })
  }, [request, topicId])

  async function loadMore() {
    const { cursor } = page
    const run = current.current
    if (!cursor || paging.current === run) return
    paging.current = run
    setMore("busy")
    const result = await settle(() => load.current({ topicId, cursor }))
    if (paging.current === run) paging.current = null
    if (current.current !== run) return
    setMore(result.ok ? null : "failed")
    if (result.ok) {
      setPage((p) => ({ ...p, posts: addUnique(p.posts, result.posts), cursor: result.nextCursor }))
    }
  }

  const change = React.useCallback((postId: string, update: (post: Post) => Post) => {
    setPage((p) => ({ ...p, posts: p.posts.map((x) => (x.id === postId ? update(x) : x)) }))
  }, [])

  const without = <T,>(map: Record<string, T>, id: string) => {
    const next = { ...map }
    delete next[id]
    return next
  }

  async function toggle(post: Post) {
    const { id } = post
    if (!actions.react) return
    const running = want.current.has(id)
    const next = !(want.current.get(id) ?? !!post.reacted)
    want.current.set(id, next)
    setWanted((all) => ({ ...all, [id]: next }))
    setReactFailed((all) => without(all, id))
    if (running) return
    for (;;) {
      const target = want.current.get(id)!
      const result = await settle(() => actions.react!(id, target))
      if (result.ok) {
        change(id, (p) => ({ ...p, reacted: result.reacted, reactions: result.reactions }))
        // Clicked again meanwhile: send the newer choice before showing the server's.
        if (want.current.get(id) !== target) continue
      } else {
        setReactFailed((all) => ({ ...all, [id]: result.error ?? true }))
      }
      want.current.delete(id)
      setWanted((all) => without(all, id))
      return
    }
  }

  const loading = page.request !== request

  return {
    posts: loading ? [] : page.posts,
    loading,
    error: loading ? undefined : page.error,
    hasMore: !loading && !!page.cursor,
    more,
    loadMore,
    reload: () => setAttempt((n) => n + 1),
    change,
    add: (post: Post) =>
      setPage((p) => ({ ...p, posts: [post, ...p.posts.filter((x) => x.id !== post.id)] })),
    drop: (postId: string) =>
      setPage((p) => ({ ...p, posts: p.posts.filter((x) => x.id !== postId) })),
    addComment: (postId: string, comment: Comment) =>
      change(postId, (p) => ({
        ...p,
        comments: [...p.comments.filter((c) => c.id !== comment.id), comment],
      })),
    wanted,
    reactFailed,
    toggle,
  }
}

export type Feed = ReturnType<typeof useFeed>
