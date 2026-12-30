"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { Composer } from "./composer"
import { COMMUNITY_FEED_DICTIONARY, type FeedLang, type FeedStrings } from "./dictionary"
import { formatter } from "./logic"
import { Alert } from "./parts"
import { PostCard } from "./post-card"
import type { FeedActions, Topic } from "./types"
import { useFeed } from "./use-feed"
import { useKeepFocus } from "./use-keep-focus"

export type CommunityFeedProps = {
  /** Your user's id, as it appears in `authorId`. */
  me: string
  actions: FeedActions
  topics?: Topic[]
  /** Controls the filter, for example from the address. */
  topicId?: string | null
  onTopicChange?: (topicId: string | null) => void
  /** Keeps the unsent post in this browser. */
  draftKey?: string
  /** IANA name. Times are written in it. */
  timeZone?: string
  lang?: FeedLang
  strings?: Partial<FeedStrings>
  className?: string
}

export function CommunityFeed({
  me,
  actions,
  topics = [],
  topicId,
  onTopicChange,
  draftKey,
  timeZone = "UTC",
  lang,
  strings,
  className,
}: CommunityFeedProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...COMMUNITY_FEED_DICTIONARY[locale], ...strings }
  const date = React.useMemo(() => formatter(locale, timeZone), [locale, timeZone])
  const [own, setOwn] = React.useState<string | null>(null)
  const active = topicId !== undefined ? topicId : own
  const feed = useFeed(actions, active ?? undefined)
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(new Set())
  const list = React.useRef<HTMLDivElement>(null)
  useKeepFocus(feed.more === "busy", list)
  // What is on screen when an answer lands, not when it was asked for.
  const showing = React.useRef(active)
  React.useEffect(() => {
    showing.current = active
  }, [active])

  const hide = (id: string) => setHidden((set) => new Set(set).add(id))
  // Pinned first; otherwise the server's order.
  const posts = [...feed.posts].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))

  function pick(id: string | null) {
    setOwn(id)
    onTopicChange?.(id)
  }

  return (
    <div dir={locale === "ar" ? "rtl" : "ltr"} data-slot="community-feed" role="group" aria-label={t.label} className={cn("flex w-full flex-col gap-4 text-start", className)}>
      {actions.createPost && (
        <Composer
          t={t}
          topics={topics}
          createPost={actions.createPost}
          uploadImage={actions.uploadImage}
          draftKey={draftKey}
          onCreated={(post) => {
            // A post for another topic waits there.
            if (!showing.current || post.topicId === showing.current) feed.add(post)
          }}
        />
      )}
      {topics.length > 0 && (
        <div role="group" aria-label={t.topics} className="flex flex-wrap gap-2">
          {[{ id: null, label: t.all }, ...topics].map((topic) => (
            <Button key={topic.id ?? ""} variant={active === topic.id ? "default" : "outline"} size="sm" aria-pressed={active === topic.id} onClick={() => pick(topic.id)}>
              {topic.label}
            </Button>
          ))}
        </div>
      )}
      <div ref={list} tabIndex={-1} aria-busy={feed.loading} className="flex flex-col gap-3 outline-none">
        {feed.loading && (
          <div role="status" className="py-10 text-center text-sm text-muted-foreground">
            {t.loading}
          </div>
        )}
        {feed.error && (
          <div className="flex flex-col items-center gap-2 py-10">
            <Alert>{feed.error === true ? t.loadFailed : feed.error}</Alert>
            <Button
              variant="outline"
              onClick={() => {
                feed.reload()
                list.current?.focus()
              }}
            >
              {t.retry}
            </Button>
          </div>
        )}
        {!feed.loading && !feed.error && !posts.length && (
          <div role="status" className="py-10 text-center text-sm text-muted-foreground">
            {t.empty}
          </div>
        )}
        {posts.map((post) => (
          <PostCard
            key={post.id}
            t={t}
            me={me}
            post={post}
            topic={topics.find((x) => x.id === post.topicId)?.label}
            actions={actions}
            feed={feed}
            date={date}
            hidden={hidden}
            hide={hide}
            onGone={() => list.current?.focus()}
          />
        ))}
        {feed.hasMore && (
          <div className="flex flex-col items-center gap-2">
            {feed.more === "failed" && <Alert>{t.loadFailed}</Alert>}
            <Button variant="outline" disabled={feed.more === "busy"} onClick={() => void feed.loadMore()}>
              {feed.more === "busy" ? t.loading : feed.more === "failed" ? t.retry : t.more}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
