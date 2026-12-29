import { type Features05Dictionary } from "@/registry/bases/base/blocks/features-05/components/features-05"

export const dictionary: Record<"en" | "ar", Features05Dictionary> = {
  en: {
    title: "Pick the way you work",
    description: "Three ways to use the service. Switch between them any time.",
    tabsLabel: "Ways to use the service",
    more: { label: "Compare all options", href: "#compare" },
    items: [
      {
        key: "solo",
        title: "On your own",
        badge: "Flexible",
        description: "Start when you like and go at your own pace.",
        rows: [
          { label: "Access", line: "Self-serve, any day", sub: "No booking needed" },
          { label: "Guides", line: "Short lessons and checklists" },
          { label: "Help", line: "Community forum" },
        ],
      },
      {
        key: "guided",
        title: "With a guide",
        badge: "Popular",
        description: "Regular sessions to keep you moving.",
        rows: [
          { label: "Rhythm", line: "A weekly session", sub: "Online or in person" },
          { label: "Plan", line: "Goals reviewed every month" },
          { label: "Help", line: "Replies within a working day" },
        ],
      },
      {
        key: "team",
        title: "As a team",
        badge: "Groups",
        description: "Shared space and one view of progress.",
        rows: [
          { label: "Seats", line: "Invite your whole group", sub: "Roles for leads and members" },
          { label: "Reports", line: "Progress in one place" },
          { label: "Help", line: "A named contact" },
        ],
      },
    ],
  },
  ar: {
    title: "اختر طريقتك في العمل",
    description: "ثلاث طرق للاستفادة من الخدمة، ويمكنك التنقل بينها متى شئت.",
    tabsLabel: "طرق استخدام الخدمة",
    more: { label: "قارن بين كل الخيارات", href: "#compare" },
    items: [
      {
        key: "solo",
        title: "بمفردك",
        badge: "مرن",
        description: "ابدأ متى أردت وتقدّم على مهلك.",
        rows: [
          { label: "الوصول", line: "خدمة ذاتية في أي يوم", sub: "دون حجز مسبق" },
          { label: "الأدلة", line: "دروس قصيرة وقوائم مراجعة" },
          { label: "المساعدة", line: "منتدى المشاركين" },
        ],
      },
      {
        key: "guided",
        title: "مع مرشد",
        badge: "الأكثر طلبًا",
        description: "جلسات منتظمة تُبقيك على الطريق.",
        rows: [
          { label: "الإيقاع", line: "جلسة أسبوعية", sub: "عن بُعد أو حضوريًا" },
          { label: "الخطة", line: "مراجعة الأهداف كل شهر" },
          { label: "المساعدة", line: "رد خلال يوم عمل" },
        ],
      },
      {
        key: "team",
        title: "ضمن فريق",
        badge: "للمجموعات",
        description: "مساحة مشتركة ونظرة واحدة على التقدم.",
        rows: [
          { label: "المقاعد", line: "ادعُ مجموعتك كلها", sub: "أدوار للمشرفين والأعضاء" },
          { label: "التقارير", line: "التقدم في مكان واحد" },
          { label: "المساعدة", line: "شخص مخصص للتواصل" },
        ],
      },
    ],
  },
}
