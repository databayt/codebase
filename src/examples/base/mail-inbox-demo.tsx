"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  MailInbox,
  type MailMessage,
} from "@/registry/bases/base/blocks/mail-inbox/components/mail-inbox"

const ME = "me@shop.example"

const TEXT = {
  en: {
    folders: ["Inbox", "Sent", "Archive"],
    people: ["Rowan Vale", "Sam Reed", "Noor Hill"],
    mail: [
      ["Your shelves are ready", "The two oak shelves are finished. Pick a time that suits you and we will bring them over."],
      ["Question about the lamp", "Does the desk lamp come with a warm bulb? I'd like it for a reading corner."],
      ["Workshop on Saturday", "A reminder that the workshop starts at ten. Bring an apron if you have one."],
      ["Invoice for March", "The invoice is in your account. Write back if a line looks wrong."],
      ["New colours in stock", "The clay mugs are back, now in three more colours."],
    ],
    sign: "Thank you",
  },
  ar: {
    folders: ["الوارد", "المرسل", "الأرشيف"],
    people: ["ريم سالم", "سامي نور", "هدى أمين"],
    mail: [
      ["رفوفك جاهزة", "انتهينا من رفَّي البلوط. اختر وقتًا يناسبك ونوصلهما إليك."],
      ["سؤال عن المصباح", "هل يأتي مصباح المكتب بإضاءة دافئة؟ أريده لركن القراءة."],
      ["ورشة يوم السبت", "تذكير بأن الورشة تبدأ في العاشرة. أحضر مريلة إن وجدت."],
      ["فاتورة شهر مارس", "الفاتورة في حسابك. راسلنا إن رأيت بندًا غير صحيح."],
      ["ألوان جديدة متوفرة", "عادت أكواب الفخار، وبثلاثة ألوان إضافية."],
    ],
    sign: "شكرًا لك",
  },
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 400))
const PAGE = 6

export default function MailInboxDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your mail server.
  const sent = React.useRef<MailMessage[]>([])
  const read = React.useRef(new Set<string>())

  const inbox = (): MailMessage[] =>
    Array.from({ length: 14 }, (_, i) => {
      const [subject, body] = t.mail[i % t.mail.length]
      const name = t.people[i % t.people.length]
      return {
        id: `in-${i}`,
        from: { name, email: `person${(i % t.people.length) + 1}@mail.example` },
        to: [{ email: ME }],
        subject,
        snippet: body,
        body: `${body}\n\nmailto:help@shop.example\n\n${t.sign},\n${name}`,
        date: new Date(Date.UTC(2026, 2, 28 - i, 9, 30)).toISOString(),
        unread: i < 3 && !read.current.has(`in-${i}`),
      }
    })

  const folder = (id: string) => (id === "inbox" ? inbox() : id === "sent" ? sent.current : [])

  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <MailInbox
        userAddress={ME}
        timeZone="UTC"
        loadFolders={async () => {
          await pause()
          const unread = inbox().filter((m) => m.unread).length
          return {
            ok: true,
            folders: ["inbox", "sent", "archive"].map((id, i) => ({
              id,
              name: t.folders[i],
              unread: id === "inbox" ? unread : 0,
            })),
          }
        }}
        loadMessages={async ({ folderId, query, cursor }) => {
          await pause()
          const found = folder(folderId).filter((m) =>
            `${m.from.name} ${m.subject} ${m.body}`.toLowerCase().includes(query.toLowerCase())
          )
          const start = Number(cursor ?? 0)
          return {
            ok: true,
            messages: found.slice(start, start + PAGE),
            nextCursor: start + PAGE < found.length ? String(start + PAGE) : undefined,
          }
        }}
        loadMessage={async (id, folderId) => {
          await pause()
          const message = folder(folderId).find((m) => m.id === id)
          return message ? { ok: true, message } : { ok: false }
        }}
        markRead={async (id) => {
          read.current.add(id)
          return { ok: true }
        }}
        sendMail={async (mail) => {
          await pause()
          sent.current.unshift({
            id: `out-${sent.current.length}`,
            from: { email: ME },
            to: mail.to.map((email) => ({ email })),
            cc: mail.cc.map((email) => ({ email })),
            subject: mail.subject,
            body: mail.body,
            snippet: mail.body.slice(0, 90),
            date: new Date().toISOString(),
          })
          return { ok: true }
        }}
      />
    </div>
  )
}
