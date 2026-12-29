import { type Hero11Dictionary } from "@/registry/bases/base/blocks/hero-11/components/hero-11"

export const dictionary: Record<"en" | "ar", Hero11Dictionary> = {
  en: {
    label: "Highlights",
    previous: "Previous slide",
    next: "Next slide",
    pause: "Pause slides",
    play: "Play slides",
    position: "Slide {n} of {total}",
    slides: [
      {
        name: "Explore",
        title: "Find a wider horizon",
        body: "Start with a clear view of where you want to go.",
        action: { label: "See the path", href: "#explore" },
      },
      {
        name: "Build",
        title: "Raise it block by block",
        body: "Small, steady steps turn a sketch into something solid.",
        action: { label: "How it works", href: "#build" },
      },
      {
        name: "Connect",
        title: "Keep everyone in orbit",
        body: "One shared centre keeps people and plans moving together.",
        action: { label: "Join in", href: "#connect" },
      },
    ],
  },
  ar: {
    label: "أبرز المحطات",
    previous: "الشريحة السابقة",
    next: "الشريحة التالية",
    pause: "إيقاف العرض مؤقتًا",
    play: "تشغيل العرض",
    position: "الشريحة {n} من {total}",
    slides: [
      {
        name: "استكشف",
        title: "افتح لنفسك أفقًا أوسع",
        body: "ابدأ برؤية واضحة للمكان الذي تريد بلوغه.",
        action: { label: "تعرّف على المسار", href: "#explore" },
      },
      {
        name: "ابنِ",
        title: "شيّدها لبنةً لبنة",
        body: "خطوات صغيرة وثابتة تحوّل الفكرة إلى بناء متين.",
        action: { label: "كيف تعمل", href: "#build" },
      },
      {
        name: "تواصل",
        title: "اجمع الكل في مدار واحد",
        body: "مركز مشترك يُبقي الناس والخطط في حركة متناغمة.",
        action: { label: "انضم إلينا", href: "#connect" },
      },
    ],
  },
}
