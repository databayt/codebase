import type { HowItWorks03Dictionary } from "@/registry/bases/base/blocks/how-it-works-03/components/how-it-works-03"

export const dictionary: Record<"en" | "ar", HowItWorks03Dictionary> = {
  en: {
    title: "Borrow the drill, keep your weekend",
    subtitle: "A shared tool shelf for the street. Pick your side to see how it goes.",
    tabsLabel: "Choose your side",
    audiences: [
      {
        key: "borrow",
        label: "I want to borrow",
        hint: "For the task that comes up twice a year.",
        steps: [
          { title: "Find it nearby", body: "Search the shelf and see which neighbours have the tool free." },
          { title: "Ask for your days", body: "Pick when you need it and say in a line what it is for." },
          { title: "Collect at the door", body: "Agree a time, check the parts together and take it home." },
          { title: "Bring it back ready", body: "Return it clean and charged, ready for the next person." },
        ],
      },
      {
        key: "lend",
        label: "I have tools to lend",
        hint: "For the things that sit in your cupboard.",
        steps: [
          { title: "Put it on the shelf", body: "Add a photo, what comes with it and anything to watch out for." },
          { title: "Say when it is free", body: "Block the days you need it yourself. The rest stays open." },
          { title: "Choose who borrows", body: "Read each request and accept only the ones that suit you." },
          { title: "Check it back in", body: "Look it over on return and mark it available again." },
        ],
      },
    ],
  },
  ar: {
    title: "استعر المثقاب ووفّر عطلتك",
    subtitle: "رفّ أدوات يتشاركه أهل الشارع. اختر جانبك لترى كيف تسير الأمور.",
    tabsLabel: "اختر جانبك",
    audiences: [
      {
        key: "borrow",
        label: "أريد أن أستعير",
        hint: "للعمل الذي لا يتكرر إلا مرتين في السنة.",
        steps: [
          { title: "ابحث عنها قريباً منك", body: "فتّش الرف واعرف أيّ الجيران أداته متاحة." },
          { title: "اطلب أيامك", body: "حدّد متى تحتاجها، واكتب في سطر فيمَ ستستعملها." },
          { title: "استلمها من الباب", body: "اتفقا على موعد، وتفقّدا القطع معاً، ثم خذها إلى بيتك." },
          { title: "أعدها جاهزة", body: "أرجعها نظيفة ومشحونة، مستعدة لمن بعدك." },
        ],
      },
      {
        key: "lend",
        label: "لديّ أدوات للإعارة",
        hint: "للأشياء التي تنام في خزانتك.",
        steps: [
          { title: "ضعها على الرف", body: "أضف صورة، وما يأتي معها، وما ينبغي الانتباه إليه." },
          { title: "حدّد متى تكون متاحة", body: "احجز الأيام التي تحتاجها أنت، ويبقى الباقي مفتوحاً." },
          { title: "اختر من يستعير", body: "اقرأ كل طلب، واقبل منه ما يناسبك فقط." },
          { title: "استلمها من جديد", body: "افحصها عند رجوعها، وأعدها إلى قائمة المتاح." },
        ],
      },
    ],
  },
}
