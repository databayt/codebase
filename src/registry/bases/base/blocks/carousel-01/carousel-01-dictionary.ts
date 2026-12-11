import { type CarouselDictionary } from "@/registry/bases/base/blocks/carousel-01/components/carousel-01"

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&h=900&q=70`

export const dictionary: Record<"en" | "ar", CarouselDictionary> = {
  en: {
    eyebrow: "Gallery",
    title: "Moments from the field",
    description: "Browse a few highlights. Pick a slide to bring it forward.",
    label: "Highlights",
    previous: "Previous slide",
    next: "Next slide",
    slides: [
      {
        title: "Neighborhood open day",
        action: { label: "See the story", href: "#" },
        image: img("photo-1521737604893-d14cc237f11d"),
        alt: "People gathered around a table during an open day",
      },
      {
        title: "Workshops that stay practical",
        action: { label: "Join a workshop", href: "#" },
        image: img("photo-1498050108023-c5249f4df085"),
        alt: "A laptop and notes on a desk",
      },
      {
        title: "Ideas on the wall",
        action: { label: "Read the notes", href: "#" },
        image: img("photo-1499951360447-b19be8fe80f5"),
        alt: "A wall covered in planning notes",
      },
      {
        title: "Measuring what matters",
        action: { label: "View the report", href: "#" },
        image: img("photo-1460925895917-afdab827c52f"),
        alt: "A dashboard with charts on a screen",
      },
    ],
  },
  ar: {
    eyebrow: "المعرض",
    title: "لحظات من الميدان",
    description: "تصفّح بعض اللقطات المميزة. اختر شريحة لتقريبها.",
    label: "أبرز اللقطات",
    previous: "الشريحة السابقة",
    next: "الشريحة التالية",
    slides: [
      {
        title: "يوم الحي المفتوح",
        action: { label: "اقرأ القصة", href: "#" },
        image: img("photo-1521737604893-d14cc237f11d"),
        alt: "أشخاص مجتمعون حول طاولة في يوم مفتوح",
      },
      {
        title: "ورش تبقى عملية",
        action: { label: "انضم إلى ورشة", href: "#" },
        image: img("photo-1498050108023-c5249f4df085"),
        alt: "حاسوب محمول وملاحظات على مكتب",
      },
      {
        title: "أفكار على الجدار",
        action: { label: "اقرأ الملاحظات", href: "#" },
        image: img("photo-1499951360447-b19be8fe80f5"),
        alt: "جدار مغطى بملاحظات التخطيط",
      },
      {
        title: "نقيس ما يهم",
        action: { label: "اطّلع على التقرير", href: "#" },
        image: img("photo-1460925895917-afdab827c52f"),
        alt: "لوحة مؤشرات برسوم بيانية على شاشة",
      },
    ],
  },
}
