import { type VideosDictionary } from "@/registry/bases/base/blocks/videos-01/components/videos-01"

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=480&q=70`

const thumbs = [
  img("photo-1521737604893-d14cc237f11d"),
  img("photo-1499951360447-b19be8fe80f5"),
  img("photo-1460925895917-afdab827c52f"),
  img("photo-1498050108023-c5249f4df085"),
  img("photo-1499750310107-5fef28a66643"),
  img("photo-1515378791036-0648a3ef77b2"),
]

export const dictionary: Record<"en" | "ar", VideosDictionary> = {
  en: {
    eyebrow: "Watch",
    title: "Documentaries and talks",
    description: "Short films and conversations worth your time.",
    playLabel: "Watch video",
    featured: [
      {
        title: "Who we are and what we want",
        description:
          "A plain-language introduction to our values, our approach and the work ahead.",
        href: "#video-1",
        image: thumbs[0],
        author: "Sara Haddad",
        date: "April 18, 2026",
        duration: "12:40",
      },
      {
        title: "Why a social contract matters",
        description:
          "How shared commitments between neighbors turn good intentions into lasting habits.",
        href: "#video-2",
        image: thumbs[1],
        author: "Omar Nasser",
        date: "April 14, 2026",
        duration: "08:15",
      },
      {
        title: "A practical economic vision",
        description:
          "Three ideas for local production and fair trade, explained with real examples.",
        href: "#video-3",
        image: thumbs[2],
        author: "Lina Farouk",
        date: "March 30, 2026",
        duration: "15:02",
      },
    ],
    more: {
      title: "More videos",
      items: [
        { title: "Inside a community workshop", href: "#video-4", image: thumbs[3], author: "Yusuf Karim", date: "March 21, 2026" },
        { title: "Notes from the reading circle", href: "#video-5", image: thumbs[4], author: "Sara Haddad", date: "March 9, 2026" },
        { title: "Remote teams, local impact", href: "#video-6", image: thumbs[5], author: "Omar Nasser", date: "February 27, 2026" },
        { title: "Open questions, honest answers", href: "#video-7", image: thumbs[0], author: "Lina Farouk", date: "February 12, 2026" },
      ],
    },
  },
  ar: {
    eyebrow: "شاهد",
    title: "وثائقيات وحوارات",
    description: "أفلام قصيرة وحوارات تستحق وقتك.",
    playLabel: "شاهد الفيديو",
    featured: [
      {
        title: "من نحن وماذا نريد",
        description: "مدخل بلغة بسيطة إلى قيمنا ونهجنا والعمل الذي ينتظرنا.",
        href: "#video-1",
        image: thumbs[0],
        author: "سارة حداد",
        date: "18 أبريل 2026",
        duration: "12:40",
      },
      {
        title: "لماذا يهم الميثاق الاجتماعي",
        description: "كيف تحوّل الالتزامات المشتركة بين الجيران النوايا الطيبة إلى عادات دائمة.",
        href: "#video-2",
        image: thumbs[1],
        author: "عمر ناصر",
        date: "14 أبريل 2026",
        duration: "08:15",
      },
      {
        title: "رؤية اقتصادية عملية",
        description: "ثلاث أفكار للإنتاج المحلي والتجارة العادلة، مشروحة بأمثلة حقيقية.",
        href: "#video-3",
        image: thumbs[2],
        author: "لينا فاروق",
        date: "30 مارس 2026",
        duration: "15:02",
      },
    ],
    more: {
      title: "المزيد من الفيديوهات",
      items: [
        { title: "داخل ورشة مجتمعية", href: "#video-4", image: thumbs[3], author: "يوسف كريم", date: "21 مارس 2026" },
        { title: "ملاحظات من حلقة القراءة", href: "#video-5", image: thumbs[4], author: "سارة حداد", date: "9 مارس 2026" },
        { title: "فرق عن بعد، أثر محلي", href: "#video-6", image: thumbs[5], author: "عمر ناصر", date: "27 فبراير 2026" },
        { title: "أسئلة مفتوحة وإجابات صريحة", href: "#video-7", image: thumbs[0], author: "لينا فاروق", date: "12 فبراير 2026" },
      ],
    },
  },
}
