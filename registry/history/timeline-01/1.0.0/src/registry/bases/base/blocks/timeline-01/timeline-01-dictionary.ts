import { type TimelineDictionary } from "@/registry/bases/base/blocks/timeline-01/components/timeline-01"

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&h=450&q=70`

const gallery = (alts: string[], ids: string[]) =>
  ids.map((id, i) => ({ src: img(id), alt: alts[i] ?? "" }))

const ids = [
  "photo-1521737604893-d14cc237f11d",
  "photo-1498050108023-c5249f4df085",
  "photo-1499951360447-b19be8fe80f5",
  "photo-1460925895917-afdab827c52f",
]

export const dictionary: Record<"en" | "ar", TimelineDictionary> = {
  en: {
    eyebrow: "Our journey",
    title: "How we got here",
    description:
      "A short look back at the milestones that shaped the work, year by year.",
    entries: [
      {
        title: "2025",
        body: [
          "Joined forces with partner groups and opened regular public meetings.",
          "Launched a shared-economy pilot with a working example people could visit.",
        ],
        images: gallery(["Public meeting", "Pilot workshop", "Planning session", "Team review"], ids),
      },
      {
        title: "2024",
        body: [
          "Published the first policy papers and a long-term strategy.",
          "Opened a community house as a home for meetings and learning.",
          "Started a public series of talks, videos and short articles.",
        ],
        images: gallery(["Community house", "Talk series", "Reading group", "Open day"], [...ids].reverse()),
      },
      {
        title: "2023",
        body: [
          "Founded the organization and wrote its founding principles.",
          "Grew student and neighborhood groups and began listening sessions.",
        ],
      },
    ],
  },
  ar: {
    eyebrow: "مسيرتنا",
    title: "كيف وصلنا إلى هنا",
    description: "نظرة سريعة على المحطات التي شكّلت العمل، عاماً بعد عام.",
    entries: [
      {
        title: "2025",
        body: [
          "توحيد الجهود مع الجهات الشريكة وبدء لقاءات عامة منتظمة.",
          "إطلاق مشروع تجريبي للاقتصاد التشاركي بمثال عملي يمكن زيارته.",
        ],
        images: gallery(["لقاء عام", "ورشة المشروع التجريبي", "جلسة تخطيط", "مراجعة الفريق"], ids),
      },
      {
        title: "2024",
        body: [
          "نشر الأوراق السياسية الأولى واستراتيجية بعيدة المدى.",
          "افتتاح دار مجتمعية كمقر للقاءات والتعلم.",
          "بدء سلسلة عامة من الحوارات والفيديوهات والمقالات القصيرة.",
        ],
        images: gallery(["الدار المجتمعية", "سلسلة الحوارات", "حلقة قراءة", "يوم مفتوح"], [...ids].reverse()),
      },
      {
        title: "2023",
        body: [
          "تأسيس المنظمة وكتابة مبادئها التأسيسية.",
          "توسيع المجموعات الطلابية والحيّية وبدء جلسات الاستماع.",
        ],
      },
    ],
  },
}
