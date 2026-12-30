"use client"

import * as React from "react"
import { Heart, MessageSquare, Pin } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Comments } from "./comments"
import type { FeedStrings } from "./dictionary"
import { safeImage } from "./logic"
import { Alert, Item } from "./parts"
import type { FeedActions, Post } from "./types"
import type { Feed } from "./use-feed"

export function PostCard({
  t,
  me,
  post,
  topic,
  actions,
  feed,
  date,
  hidden,
  hide,
  onGone,
}: {
  t: FeedStrings
  me: string
  post: Post
  topic?: string
  actions: FeedActions
  feed: Feed
  date: (iso: string) => string
  hidden: ReadonlySet<string>
  hide: (id: string) => void
  onGone: () => void
}) {
  const [open, setOpen] = React.useState(false)
  const stub = React.useRef<HTMLDivElement>(null)
  const reported = hidden.has(post.id)
  const liked = feed.wanted[post.id] ?? !!post.reacted
  const count = Math.max(0, post.reactions + Number(liked) - Number(!!post.reacted))
  const failed = feed.reactFailed[post.id]
  const { id } = post

  // Focus moves when a report lands, not when a hidden post is listed again.
  const was = React.useRef(reported)
  React.useEffect(() => {
    if (reported && !was.current) stub.current?.focus()
    was.current = reported
  }, [reported])

  if (reported) {
    return (
      <div ref={stub} tabIndex={-1} className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {t.reported}
      </div>
    )
  }

  const moderate = (action: "pin" | "unpin" | "remove") => async () => {
    const result = await actions.moderate!(id, action)
    if (!result.ok) return result
    if (action === "remove") feed.drop(id)
    else feed.change(id, (p) => ({ ...p, pinned: action === "pin" }))
    return result
  }

  return (
    <article aria-label={post.authorName} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
        <span className="text-sm font-semibold text-foreground">{post.authorName}</span>
        <time dateTime={post.createdAt}>{date(post.createdAt)}</time>
        {topic && <span className="rounded-full bg-muted px-2 py-0.5">{topic}</span>}
        {post.pinned && (
          <span className="ms-auto flex items-center gap-1">
            <Pin className="size-3" aria-hidden />
            {t.pinned}
          </span>
        )}
      </div>
      <Item
        t={t}
        text={post.text}
        about={post.authorName}
        mine={post.authorId === me}
        onEdit={
          actions.editPost &&
          (async (text) => {
            const result = await actions.editPost!(id, text)
            if (result.ok) feed.change(id, (p) => ({ ...p, text }))
            return result
          })
        }
        onDelete={
          actions.deletePost &&
          (async () => {
            const result = await actions.deletePost!(id)
            if (result.ok) feed.drop(id)
            return result
          })
        }
        onReport={
          actions.report &&
          (async (report) => {
            const result = await actions.report!({ ...report, postId: id })
            if (result.ok) hide(id)
            return result
          })
        }
        pinned={post.pinned}
        onPin={post.can?.pin && actions.moderate ? moderate(post.pinned ? "unpin" : "pin") : undefined}
        onRemove={post.can?.remove && actions.moderate ? moderate("remove") : undefined}
        onGone={onGone}
      >
        {!!post.images?.length && (
          <div className={cn("grid gap-2", post.images.length > 1 && "grid-cols-2")}>
            {post.images.map((image, i) =>
              safeImage(image.url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={image.url} alt={image.alt ?? t.picture} loading="lazy" className="aspect-video w-full rounded-lg bg-muted object-cover" />
              ) : null
            )}
          </div>
        )}
      </Item>
      <div className="flex items-center gap-2">
        {actions.react && (
          <Button variant={liked ? "secondary" : "outline"} size="sm" aria-pressed={liked} aria-label={`${t.like} (${count})`} onClick={() => void feed.toggle(post)}>
            <Heart className={cn(liked && "fill-current")} />
            <span className="tabular-nums">{count}</span>
          </Button>
        )}
        <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          <MessageSquare />
          {t.comments.replace("{n}", String(post.comments.length))}
        </Button>
      </div>
      {failed && <Alert>{failed === true ? t.reactFailed : failed}</Alert>}
      {open && (
        <Comments
          t={t}
          me={me}
          post={post}
          actions={actions}
          date={date}
          hidden={hidden}
          hide={hide}
          onAdded={(comment) => feed.addComment(id, comment)}
          onChange={(update) => feed.change(id, (p) => ({ ...p, comments: update(p.comments) }))}
        />
      )}
    </article>
  )
}
