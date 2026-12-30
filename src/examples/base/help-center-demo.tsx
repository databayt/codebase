"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  HelpCenter,
  type Article,
  type Result,
} from "@/registry/bases/base/blocks/help-center/components/help-center"

const TEXT = {
  en: {
    categories: [
      ["Orders", "Placing, changing and following an order."],
      ["Your account", "Signing in and keeping your details right."],
    ],
    topics: ["An order", "My account", "Something else"],
    change: ["Change or cancel an order", "You can change an order until it is packed.", "cancel edit refund"],
    changeBody: {
      before: "Open your orders and choose the one you want to change.",
      first: "While it is being prepared",
      steps: ["Open the order.", "Choose Change or Cancel.", "Confirm your choice."],
      second: "After it has been packed",
      after: "A packed order cannot be changed, but you can return it once it arrives.",
      note: "Money for a cancelled order goes back the way you paid.",
    },
    track: ["Follow your delivery", "See where your parcel is today.", "tracking courier late"],
    trackBody: "Every order page shows its latest step. It updates when the parcel moves.",
    password: ["Reset your password", "Get back in when you have forgotten it.", "sign in login locked"],
    passwordBody: ["Choose Forgot password on the sign-in page.", "Open the message we send you.", "Pick a new password."],
    link: "Back to the start",
  },
  ar: {
    categories: [
      ["الطلبات", "إنشاء الطلب وتعديله ومتابعته."],
      ["حسابك", "تسجيل الدخول وضبط بياناتك."],
    ],
    topics: ["طلب", "حسابي", "أمر آخر"],
    change: ["تعديل الطلب أو إلغاؤه", "يمكنك تعديل الطلب ما لم يُغلَّف.", "الغاء تغيير استرجاع"],
    changeBody: {
      before: "افتح طلباتك واختر الطلب الذي تريد تغييره.",
      first: "أثناء التجهيز",
      steps: ["افتح الطلب.", "اختر التعديل أو الإلغاء.", "أكّد اختيارك."],
      second: "بعد التغليف",
      after: "الطلب المغلَّف لا يُعدَّل، لكن يمكنك إرجاعه بعد وصوله.",
      note: "يعود مبلغ الطلب الملغى بالطريقة التي دفعت بها.",
    },
    track: ["متابعة التوصيل", "اعرف أين وصل طردك اليوم.", "تتبع المندوب تأخير"],
    trackBody: "تعرض صفحة كل طلب آخر خطوة فيه، وتتحدث كلما تحرك الطرد.",
    password: ["إعادة تعيين كلمة المرور", "استعد حسابك إن نسيتها.", "دخول تسجيل مغلق"],
    passwordBody: ["اختر «نسيت كلمة المرور» في صفحة الدخول.", "افتح الرسالة التي نرسلها إليك.", "اختر كلمة مرور جديدة."],
    link: "العودة إلى البداية",
  },
}

const pretend = async (): Promise<Result> => {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { ok: true }
}

export default function HelpCenterDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const meta = (id: string, categoryId: string, [title, summary, keywords]: string[]) => ({
    id,
    categoryId,
    title,
    summary,
    keywords: keywords.split(" "),
  })
  const c = t.changeBody
  const articles: Article[] = [
    {
      ...meta("change", "orders", t.change),
      body: [
        { type: "paragraph", text: c.before },
        { type: "heading", text: c.first },
        { type: "steps", items: c.steps },
        { type: "heading", text: c.second },
        { type: "paragraph", text: c.after },
        { type: "note", text: c.note },
        { type: "link", href: "/", label: t.link },
      ],
    },
    { ...meta("track", "orders", t.track), body: [{ type: "paragraph", text: t.trackBody }] },
    { ...meta("password", "account", t.password), body: [{ type: "steps", items: t.passwordBody }] },
  ]

  return (
    <div className="mx-auto w-full max-w-2xl p-4 sm:p-6">
      <HelpCenter
        articles={articles}
        categories={["orders", "account"].map((id, i) => ({
          id,
          title: t.categories[i][0],
          description: t.categories[i][1],
        }))}
        topics={["order", "account", "other"].map((id, i) => ({ id, label: t.topics[i] }))}
        sendFeedback={pretend}
        sendContact={pretend}
      />
    </div>
  )
}
