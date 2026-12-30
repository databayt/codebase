"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import type { FeedStrings } from "./dictionary"
import { keyFor } from "./logic"
import { Alert, Item, useOnce } from "./parts"
import type { Comment, FeedActions, Post } from "./types"

/** Keeps its text through a failure, and whatever is typed while sending. */
function CommentBox({
  t,
  label,
  focus,
  onSend,
}: {
  t: FeedStrings
  label: string
  focus?: boolean
  onSend: (text: string, key: (body: string) => string) => Promise<{ ok: boolean; error?: string }>
}) {
  const [text, setText] = React.useState("")
  const { busy, error, run } = useOnce(t)
  const held = React.useRef<{ key: string; body: string } | null>(null)
  const box = React.useRef<HTMLTextAreaElement>(null)

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (event) => {
        event.preventDefault()
        const sent = text
        if (!sent.trim()) return
        if (!(await run(() => onSend(sent.trim(), (body) => keyFor(held, body))))) return
        held.current = null
        setText((now) => (now === sent ? "" : now))
        box.current?.focus()
      }}
    >
      <div className="flex items-end gap-2">
        <Textarea ref={box} autoFocus={focus} dir="auto" rows={1} maxLength={2000} aria-label={label} placeholder={label} className="min-h-9 min-w-0 flex-1" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" size="sm" disabled={busy || !text.trim()}>
          {t.send}
        </Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </form>
  )
}

export type CommentsProps = {
  t: FeedStrings
  me: string
  post: Post
  actions: FeedActions
  date: (iso: string) => string
  hidden: ReadonlySet<string>
  hide: (id: string) => void
  onAdded: (comment: Comment) => void
  onChange: (update: (comments: Comment[]) => Comment[]) => void
}

export function Comments({ t, me, post, actions, date, hidden, hide, onAdded, onChange }: CommentsProps) {
  const [replying, setReplying] = React.useState<string | null>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const reported = React.useRef("")
  React.useEffect(() => {
    if (!hidden.has(reported.current)) return
    root.current?.querySelector<HTMLElement>(`[data-stub="${CSS.escape(reported.current)}"]`)?.focus()
    reported.current = ""
  }, [hidden])
  const top = post.comments.filter((c) => !c.parentId)

  const send = (parentId: string | undefined) => async (text: string, key: (body: string) => string) => {
    const result = await actions.addComment!({ key: key(text), postId: post.id, parentId, text })
    if (result.ok) onAdded(result.comment)
    return result
  }

  function render(comment: Comment, parent: Comment) {
    if (hidden.has(comment.id)) {
      return (
        <div tabIndex={-1} data-stub={comment.id} className="text-sm text-muted-foreground">
          {t.reported}
        </div>
      )
    }
    const mine = comment.authorId === me
    return (
      <div className="rounded-lg bg-muted/50 px-3 py-2">
        <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{comment.authorName}</span>
          <time dateTime={comment.createdAt}>{date(comment.createdAt)}</time>
        </div>
        <Item
          t={t}
          text={comment.text}
          about={comment.authorName}
          mine={mine}
          onEdit={
            actions.editComment &&
            (async (text) => {
              const result = await actions.editComment!(post.id, comment.id, text)
              if (result.ok) onChange((all) => all.map((c) => (c.id === comment.id ? { ...c, text } : c)))
              return result
            })
          }
          onDelete={
            actions.deleteComment &&
            (async () => {
              const result = await actions.deleteComment!(post.id, comment.id)
              // Its replies go with it.
              if (result.ok) onChange((all) => all.filter((c) => c.id !== comment.id && c.parentId !== comment.id))
              return result
            })
          }
          onReport={
            actions.report &&
            (async (report) => {
              const result = await actions.report!({ ...report, postId: post.id, commentId: comment.id })
              if (result.ok) {
                reported.current = comment.id
                hide(comment.id)
              }
              return result
            })
          }
          onGone={() => root.current?.focus()}
        />
        {actions.addComment && (
          <Button variant="link" size="sm" className="h-auto px-0" aria-label={`${t.reply}: ${comment.authorName}`} aria-expanded={replying === parent.id} onClick={() => setReplying(replying === parent.id ? null : parent.id)}>
            {t.reply}
          </Button>
        )}
      </div>
    )
  }

  return (
    <div ref={root} tabIndex={-1} className="flex flex-col gap-2 border-t pt-3 outline-none">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {top.map((comment) => (
          <li key={comment.id} data-comment={comment.id} className="m-0 flex flex-col gap-2">
            {render(comment, comment)}
            {!hidden.has(comment.id) && (
              <ul className="m-0 flex list-none flex-col gap-2 p-0 ps-6">
                {post.comments
                  .filter((reply) => reply.parentId === comment.id)
                  .map((reply) => (
                    <li key={reply.id} data-comment={reply.id} className="m-0">
                      {render(reply, comment)}
                    </li>
                  ))}
                {replying === comment.id && (
                  <li className="m-0">
                    <CommentBox t={t} focus label={t.writeReply} onSend={send(comment.id)} />
                  </li>
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {actions.addComment && <CommentBox t={t} label={t.writeComment} onSend={send(undefined)} />}
    </div>
  )
}
