"use client"

import * as React from "react"
import { Info, ThumbsDown, ThumbsUp } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import { ArticleList } from "./article-list"
import type { HelpStrings } from "./dictionary"
import { safeHref, safeImage, settle } from "./logic"
import type { Article, ArticleNode, Feedback, Result } from "./types"
import { useKeepFocus } from "./use-keep-focus"

function Node({ node, anchor, t }: { node: ArticleNode; anchor: string; t: HelpStrings }) {
  switch (node.type) {
    case "paragraph":
      return <div>{node.text}</div>
    case "heading":
      return (
        <div id={anchor} role="heading" aria-level={3} tabIndex={-1} className="mt-2 scroll-mt-4 text-base font-semibold outline-none focus-visible:underline">
          {node.text}
        </div>
      )
    case "list":
    case "steps": {
      const Tag = node.type === "steps" ? "ol" : "ul"
      return (
        <Tag className={`m-0 flex flex-col gap-1.5 p-0 ps-5 ${node.type === "steps" ? "list-decimal" : "list-disc"}`}>
          {node.items.map((item, i) => (
            <li key={i} className="m-0">
              {item}
            </li>
          ))}
        </Tag>
      )
    }
    case "note":
      return (
        <div role="note" className="flex gap-2 rounded-lg border bg-muted/50 p-3">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <span className="sr-only">{t.note}: </span>
            {node.text}
          </div>
        </div>
      )
    case "image": {
      const src = safeImage(node.src)
      return src ? (
        <figure className="m-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={node.alt} loading="lazy" className="w-full rounded-lg border" />
          {node.caption && <figcaption className="mt-1 text-xs text-muted-foreground">{node.caption}</figcaption>}
        </figure>
      ) : null
    }
    case "link": {
      const href = safeHref(node.href)
      if (!href) return <div>{node.label}</div>
      const away = !href.startsWith("/")
      return (
        <div>
          <a href={href} target={away ? "_blank" : undefined} rel={away ? "noopener noreferrer" : undefined} className="font-medium underline underline-offset-4">
            {node.label}
          </a>
        </div>
      )
    }
  }
}

export type Vote = {
  helpful?: boolean
  reason: string
  state: "open" | "busy" | "failed" | "done"
  error?: string
}

/** One answer per article, kept while the reader moves around. */
export function useFeedback(send?: (feedback: Feedback) => Promise<Result>) {
  const [votes, setVotes] = React.useState<Record<string, Vote>>({})
  const flying = React.useRef(new Set<string>())
  const patch = (id: string, next: Partial<Vote>) =>
    setVotes((all) => ({ ...all, [id]: { ...(all[id] ?? { reason: "", state: "open" }), ...next } }))

  async function submit(feedback: Feedback) {
    const id = feedback.articleId
    if (!send || flying.current.has(id)) return
    flying.current.add(id)
    patch(id, { state: "busy", helpful: feedback.helpful })
    const result = await settle(() => send(feedback))
    flying.current.delete(id)
    patch(id, result.ok ? { state: "done" } : { state: "failed", error: result.error })
  }

  return { votes, patch, submit, enabled: !!send }
}

function Helpful({ id, t, feedback }: { id: string; t: HelpStrings; feedback: ReturnType<typeof useFeedback> }) {
  const vote = feedback.votes[id] ?? { reason: "", state: "open" }
  const busy = vote.state === "busy"
  useKeepFocus(busy)
  const done = React.useRef<HTMLDivElement>(null)
  const sent = vote.state === "done"
  const was = React.useRef(sent)

  React.useEffect(() => {
    if (sent && !was.current) done.current?.focus()
    was.current = sent
  }, [sent])

  if (sent) {
    return (
      <div ref={done} tabIndex={-1} role="status" className="border-t pt-4 text-sm outline-none">
        {t.thanks}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      <div role="group" aria-label={t.helpful} className="flex flex-wrap items-center gap-2 text-sm">
        <span className="me-1 font-medium">{t.helpful}</span>
        <Button variant={vote.helpful === true ? "secondary" : "outline"} size="sm" disabled={busy} onClick={() => void feedback.submit({ articleId: id, helpful: true })}>
          <ThumbsUp /> {t.yes}
        </Button>
        <Button variant={vote.helpful === false ? "secondary" : "outline"} size="sm" aria-expanded={vote.helpful === false} disabled={busy} onClick={() => feedback.patch(id, { helpful: false, state: "open" })}>
          <ThumbsDown /> {t.no}
        </Button>
      </div>
      {vote.helpful === false && (
        <form
          className="flex flex-col items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void feedback.submit({ articleId: id, helpful: false, reason: vote.reason.trim() || undefined })
          }}
        >
          <Textarea autoFocus aria-label={t.why} placeholder={t.why} maxLength={1000} readOnly={busy} value={vote.reason} onChange={(e) => feedback.patch(id, { reason: e.target.value })} />
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? t.sending : t.sendFeedback}
          </Button>
        </form>
      )}
      {vote.state === "failed" && (
        <div role="alert" className="text-sm text-destructive">
          {vote.error ?? t.feedbackFailed}
        </div>
      )}
    </div>
  )
}

export function ArticleView({
  article,
  others,
  t,
  feedback,
  onOpen,
}: {
  article: Article
  others: Article[]
  t: HelpStrings
  feedback: ReturnType<typeof useFeedback>
  onOpen: (id: string) => void
}) {
  const base = React.useId()
  // By position: two headings may read the same.
  const headings = article.body.flatMap((node, i) => (node.type === "heading" ? [{ i, text: node.text }] : []))

  function jump(i: number) {
    const target = document.getElementById(`${base}-${i}`)
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    target?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" })
    target?.focus({ preventScroll: true })
  }

  return (
    <article className="flex flex-col gap-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
      {headings.length > 1 && (
        <nav aria-label={t.contents} className="rounded-lg border p-3">
          <div className="mb-1 font-medium">{t.contents}</div>
          <ul className="m-0 list-none p-0">
            {headings.map((heading) => (
              <li key={heading.i} className="m-0">
                <button type="button" onClick={() => jump(heading.i)} className="w-full rounded-md py-1.5 text-start text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
                  {heading.text}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {article.body.map((node, i) => (
        <Node key={i} node={node} anchor={`${base}-${i}`} t={t} />
      ))}
      {feedback.enabled && <Helpful key={article.id} id={article.id} t={t} feedback={feedback} />}
      {others.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-4">
          <div role="heading" aria-level={3} className="font-semibold">
            {t.related}
          </div>
          <ArticleList articles={others} onOpen={onOpen} />
        </div>
      )}
    </article>
  )
}
