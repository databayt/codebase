"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  Messenger,
  type Conversation,
  type Message,
  type OutgoingMessage,
} from "@/registry/bases/base/blocks/messenger/components/messenger"

const TEXT = {
  en: {
    chats: ["Lina Haddad", "Weekend pottery group", "Omar at the print shop"],
    names: ["Lina", "Tariq", "Omar"],
    lines: [
      "Is the blue glaze still drying?",
      "Yes, give it until this evening.",
      "Good. I'll bring the two small bowls then.",
      "Could you also bring the wooden tool?",
      "Of course, it's already in my bag.",
    ],
    group: ["Who has the key on Saturday?", "I do. Doors open at ten."],
    print: ["The posters are ready whenever you pass by."],
    answer: "Noted, see you there.",
  },
  ar: {
    chats: ["لينا حداد", "ورشة الفخار الأسبوعية", "عمر من المطبعة"],
    names: ["لينا", "طارق", "عمر"],
    lines: [
      "هل جفّ الطلاء الأزرق؟",
      "ليس بعد، أمهله حتى المساء.",
      "حسنًا، سأحضر الوعاءين الصغيرين وقتها.",
      "وهل تحضر معك الأداة الخشبية؟",
      "بالتأكيد، وضعتها في حقيبتي.",
    ],
    group: ["من معه المفتاح يوم السبت؟", "معي. نفتح الأبواب في العاشرة."],
    print: ["الملصقات جاهزة، مرّ لاستلامها متى شئت."],
    answer: "تمام، نلتقي هناك.",
  },
}

const ME = "me"
const pause = () => new Promise((resolve) => setTimeout(resolve, 500))
const at = (day: number, minute: number) =>
  new Date(Date.UTC(2026, 2, day, 9, minute)).toISOString()

export default function MessengerDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]

  const say = (
    conversationId: string,
    n: number,
    senderId: string,
    senderName: string,
    text: string,
    sentAt: string
  ): Message => ({ id: `${conversationId}-${n}`, conversationId, senderId, senderName, text, sentAt })

  const [messages, setMessages] = React.useState<Message[]>(() => [
    ...t.lines.map((line, i) =>
      say("a", i + 1, i % 2 ? ME : "lina", t.names[0], line, at(i < 2 ? 3 : 4, i * 7))
    ),
    say("b", 1, "tariq", t.names[1], t.group[0], at(2, 10)),
    say("b", 2, "lina", t.names[0], t.group[1], at(2, 14)),
    say("c", 1, "omar", t.names[2], t.print[0], at(1, 40)),
  ])
  const [older, setOlder] = React.useState(true)
  const [unread, setUnread] = React.useState<Record<string, number>>({ b: 2 })

  const conversations: Conversation[] = ["a", "b", "c"].map((id, i) => {
    const own = messages.filter((m) => m.conversationId === id)
    const last = own[own.length - 1]
    return {
      id,
      title: t.chats[i],
      group: id === "b",
      unread: unread[id],
      preview: last?.deleted ? undefined : last?.text,
      lastAt: last?.sentAt,
      hasOlder: id === "a" && older,
    }
  })

  // Stands in for your server, and for the socket that echoes what you send.
  async function send(out: OutgoingMessage) {
    await pause()
    const message: Message = { ...out, id: `sent-${out.clientId}`, senderId: ME, sentAt: new Date().toISOString() }
    setMessages((list) => [...list, message])
    return { ok: true as const, message }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-2 sm:p-6">
      <Messenger
        me={ME}
        conversations={conversations}
        messages={messages}
        defaultConversationId="a"
        send={send}
        remove={async (_, id) => {
          await pause()
          setMessages((list) => list.map((m) => (m.id === id ? { ...m, deleted: true } : m)))
          return { ok: true }
        }}
        upload={async (file) => {
          await pause()
          return { ok: true, attachment: { id: `${file.name}-${file.size}`, name: file.name, size: file.size } }
        }}
        loadOlder={async () => {
          await pause()
          setMessages((list) => [
            ...t.lines.map((line, i) =>
              say("a", -i - 1, i % 2 ? ME : "lina", t.names[0], line, at(1, i * 3))
            ),
            ...list,
          ])
          setOlder(false)
          return { ok: true }
        }}
        markRead={async (id) => {
          setUnread((all) => ({ ...all, [id]: 0 }))
          return { ok: true }
        }}
      />
    </div>
  )
}
