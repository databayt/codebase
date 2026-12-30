"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  CommunityFeed,
  type FeedActions,
  type Post,
} from "@/registry/bases/base/blocks/community-feed/components/community-feed"

const TEXT = {
  en: {
    topics: ["Questions", "Show and tell"],
    people: ["Nadia Karim", "Yusuf Adel", "Salma Idris"],
    posts: [
      "Welcome everyone. Be kind, stay on topic, and report anything that is not.",
      "My first glazed bowl came out of the kiln this morning. The colour is better than I hoped.",
      "Which paper do you use for block printing? Mine keeps curling.",
      "I made a small shelf from offcuts over the weekend.",
      "Is anyone free to share a ride to the Saturday market?",
    ],
    comments: ["That colour is lovely.", "Thank you! It was a lucky mix."],
  },
  ar: {
    topics: ["أسئلة", "أعمالنا"],
    people: ["نادية كريم", "يوسف عادل", "سلمى إدريس"],
    posts: [
      "أهلًا بالجميع. تلطّفوا في الحديث، والتزموا بالموضوع، وأبلغوا عمّا يخالف ذلك.",
      "خرج أول وعاء مزجج لي من الفرن هذا الصباح، ولونه أجمل مما توقعت.",
      "أي ورق تستعملون للطباعة بالقوالب؟ ورقي يلتف دائمًا.",
      "صنعت رفًا صغيرًا من بقايا الخشب في العطلة.",
      "هل من أحد يشاركني الطريق إلى سوق السبت؟",
    ],
    comments: ["اللون رائع فعلًا.", "شكرًا! كانت خلطة موفقة."],
  },
}

const ME = "me"
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 90'><rect width='160' height='90' fill='slategray'/><circle cx='80' cy='48' r='24' fill='gainsboro'/></svg>"
)}`
const pause = () => new Promise((resolve) => setTimeout(resolve, 400))
const ok = async () => {
  await pause()
  return { ok: true as const }
}

export default function CommunityFeedDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]

  // Stands in for your database.
  const store = React.useRef<Post[] | null>(null)
  const all = () =>
    (store.current ??= t.posts.map((text, i): Post => ({
      id: `p${i}`,
      authorId: i === 3 ? ME : `u${i % 3}`,
      authorName: t.people[i % 3],
      text,
      createdAt: new Date(Date.UTC(2026, 2, 20 - i, 9, 15)).toISOString(),
      topicId: i === 2 || i === 4 ? "ask" : i ? "show" : undefined,
      images: i === 1 ? [{ url: PICTURE }] : undefined,
      pinned: i === 0,
      reactions: [12, 7, 2, 4, 0][i],
      can: { pin: true, remove: i !== 0 },
      comments:
        i === 1
          ? [
              { id: "c1", authorId: "u2", authorName: t.people[2], text: t.comments[0], createdAt: "2026-03-19T10:00:00Z" },
              { id: "c2", parentId: "c1", authorId: "u1", authorName: t.people[1], text: t.comments[1], createdAt: "2026-03-19T10:20:00Z" },
            ]
          : [],
    })))

  const actions: FeedActions = {
    load: async ({ topicId, cursor }) => {
      await pause()
      const found = all().filter((p) => !topicId || p.topicId === topicId)
      const start = Number(cursor ?? 0)
      return {
        ok: true,
        posts: found.slice(start, start + 3),
        nextCursor: start + 3 < found.length ? String(start + 3) : undefined,
      }
    },
    createPost: async ({ key, text, topicId, images }) => {
      await pause()
      const post: Post = {
        id: key,
        authorId: ME,
        authorName: t.people[0],
        text,
        topicId,
        images: images.map((url) => ({ url })),
        createdAt: new Date().toISOString(),
        reactions: 0,
        comments: [],
      }
      store.current = [post, ...all()]
      return { ok: true, post }
    },
    addComment: async ({ key, parentId, text }) => {
      await pause()
      return {
        ok: true,
        comment: { id: key, parentId, text, authorId: ME, authorName: t.people[0], createdAt: new Date().toISOString() },
      }
    },
    react: async (id, on) => {
      await pause()
      const post = all().find((p) => p.id === id)!
      post.reactions += Number(on) - Number(!!post.reacted)
      post.reacted = on
      return { ok: true, reactions: post.reactions, reacted: on }
    },
    uploadImage: async () => {
      await pause()
      return { ok: true, url: PICTURE }
    },
    editPost: ok,
    deletePost: ok,
    editComment: ok,
    deleteComment: ok,
    report: ok,
    moderate: ok,
  }

  return (
    <div className="mx-auto w-full max-w-xl p-3 sm:p-6">
      <CommunityFeed
        me={ME}
        actions={actions}
        topics={[
          { id: "ask", label: t.topics[0] },
          { id: "show", label: t.topics[1] },
        ]}
      />
    </div>
  )
}
