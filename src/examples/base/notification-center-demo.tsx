"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  NotificationCenter,
  type NotificationItem,
  type NotificationPreferences,
} from "@/registry/bases/base/blocks/notification-center/components/notification-center"

const TEXT = {
  en: {
    bar: "Your workshop",
    send: "Send a new one",
    fresh: "A new booking request",
    open: "See the request",
    items: [
      ["Ren left a comment", "“Can we move the glazing to Friday?”"],
      ["The kiln finished firing", "Shelf two is ready to unload."],
      ["Clay delivery confirmed", "Four boxes arrive next week."],
      ["Your monthly summary is ready", ""],
      ["A seat opened in the evening class", "One person is on the waiting list."],
      ["The studio calendar changed", "Saturday now starts an hour later."],
    ],
    kinds: [
      ["comments", "Comments", "Replies and mentions."],
      ["bookings", "Bookings", "New, moved and cancelled."],
      ["account", "Account safety", "Sign-ins and password changes."],
    ],
    channels: [
      ["app", "In the app"],
      ["mail", "Email"],
    ],
  },
  ar: {
    bar: "ورشتك",
    send: "أرسل إشعارًا جديدًا",
    fresh: "طلب حجز جديد",
    open: "عرض الطلب",
    items: [
      ["ترك رامي تعليقًا", "«هل ننقل التزجيج إلى الجمعة؟»"],
      ["انتهى الفرن من الحرق", "الرف الثاني جاهز للتفريغ."],
      ["تأكد وصول الصلصال", "أربعة صناديق تصل الأسبوع القادم."],
      ["ملخصك الشهري جاهز", ""],
      ["شغر مقعد في الدرس المسائي", "على قائمة الانتظار شخص واحد."],
      ["تغيّر تقويم المرسم", "صار السبت يبدأ متأخرًا ساعة."],
    ],
    kinds: [
      ["comments", "التعليقات", "الردود والإشارات إليك."],
      ["bookings", "الحجوزات", "الجديدة والمنقولة والملغاة."],
      ["account", "أمان الحساب", "تسجيلات الدخول وتغيير كلمة المرور."],
    ],
    channels: [
      ["app", "داخل التطبيق"],
      ["mail", "البريد"],
    ],
  },
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 500))

export default function NotificationCenterDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database and your live channel.
  const store = React.useRef<NotificationItem[] | null>(null)
  const listener = React.useRef<() => void>(undefined)
  const all = () =>
    (store.current ??= t.items.map(([title, body], i) => ({
      id: `n-${i}`,
      title,
      body,
      createdAt: new Date(Date.now() - i * 9 * 3_600_000).toISOString(),
      read: i > 1,
      href: i === 0 ? "/comments" : i === 4 ? "/classes" : undefined,
    })))
  const prefs = React.useRef<NotificationPreferences["values"]>({
    comments: { app: true, mail: false },
    bookings: { app: true, mail: true },
    account: { app: true, mail: true },
  })

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-start gap-3 p-4">
      <div className="flex w-full items-center justify-between rounded-xl border bg-card p-2 ps-4">
        <span className="font-medium">{t.bar}</span>
        <NotificationCenter
          // The preview has no such pages, so it stays put.
          onAction={(_, event) => event.preventDefault()}
          loadNotifications={async ({ filter, cursor }) => {
            await pause()
            const found = all().filter((n) => filter === "all" || !n.read)
            const from = cursor ? found.findIndex((n) => n.id === cursor) + 1 : 0
            const items = found.slice(from, from + 4).map((n) => ({ ...n }))
            return {
              ok: true,
              items,
              cursor: found.length > from + 4 ? items.at(-1)!.id : undefined,
              unread: all().filter((n) => !n.read).length,
            }
          }}
          markRead={async (id) => {
            await pause()
            all().find((n) => n.id === id)!.read = true
            return { ok: true }
          }}
          markAllRead={async ({ upTo }) => {
            await pause()
            for (const n of all()) if (n.createdAt <= upTo) n.read = true
            return { ok: true }
          }}
          subscribe={(onChange) => {
            listener.current = onChange
            return () => (listener.current = undefined)
          }}
          loadPreferences={async () => {
            await pause()
            return {
              ok: true,
              preferences: {
                kinds: t.kinds.map(([id, label, description]) => ({ id, label, description })),
                channels: t.channels.map(([id, label]) => ({ id, label })),
                values: structuredClone(prefs.current),
                fixed: { account: ["mail"] },
              },
            }
          }}
          savePreference={async ({ kind, channel, enabled }) => {
            await pause()
            prefs.current[kind][channel] = enabled
            return { ok: true }
          }}
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          const fresh: NotificationItem = {
            id: `n-${all().length}`,
            title: t.fresh,
            createdAt: new Date().toISOString(),
            read: false,
            href: "/requests",
            actionLabel: t.open,
          }
          store.current = [fresh, ...all()]
          listener.current?.()
        }}
      >
        {t.send}
      </Button>
    </div>
  )
}
