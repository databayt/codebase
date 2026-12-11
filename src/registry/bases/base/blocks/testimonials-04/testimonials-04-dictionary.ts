import { type TestimonialsDictionary } from "@/registry/bases/base/blocks/testimonials-04/components/testimonials-04"

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&h=600&q=70`

const photos = [
  img("photo-1573496359142-b8d87734a5a2"),
  img("photo-1507003211169-0a1dd7228f2d"),
  img("photo-1580489944761-15a19d654956"),
  img("photo-1500648767791-00dcc994a43e"),
]

export const dictionary: Record<"en" | "ar", TestimonialsDictionary> = {
  en: {
    eyebrow: "In their words",
    title: "What people are saying",
    description: "Short notes from the people who work with us every day.",
    previous: "Previous testimonial",
    next: "Next testimonial",
    counter: "{current} of {total}",
    items: [
      {
        name: "Sara Haddad",
        designation: "Program lead",
        quote:
          "The team listens first and builds second. Every plan we shared came back clearer, simpler and ready to use.",
        image: photos[0],
        href: "#",
      },
      {
        name: "Omar Nasser",
        designation: "Community organizer",
        quote:
          "We finally had one place to bring ideas, test them with neighbors and turn the best ones into real projects.",
        image: photos[1],
        href: "#",
      },
      {
        name: "Lina Farouk",
        designation: "Volunteer coordinator",
        quote:
          "Onboarding took an afternoon. By the end of the week our volunteers were running their own sessions.",
        image: photos[2],
        href: "#",
      },
      {
        name: "Yusuf Karim",
        designation: "Partner organization",
        quote:
          "Reliable, open about trade-offs and always on time. It is rare to find a partner who makes work feel lighter.",
        image: photos[3],
        href: "#",
      },
    ],
  },
  ar: {
    eyebrow: "بكلماتهم",
    title: "ماذا يقول الناس",
    description: "ملاحظات قصيرة من الذين يعملون معنا كل يوم.",
    previous: "الشهادة السابقة",
    next: "الشهادة التالية",
    counter: "{current} من {total}",
    items: [
      {
        name: "سارة حداد",
        designation: "مسؤولة البرامج",
        quote:
          "الفريق يستمع أولاً ثم يبني. كل خطة شاركناها عادت أوضح وأبسط وجاهزة للاستخدام.",
        image: photos[0],
        href: "#",
      },
      {
        name: "عمر ناصر",
        designation: "منظّم مجتمعي",
        quote:
          "وجدنا أخيراً مكاناً واحداً نطرح فيه الأفكار ونجرّبها مع الجيران ونحوّل أفضلها إلى مشاريع حقيقية.",
        image: photos[1],
        href: "#",
      },
      {
        name: "لينا فاروق",
        designation: "منسّقة المتطوعين",
        quote:
          "استغرق الانضمام عصر يوم واحد. وبنهاية الأسبوع كان المتطوعون يديرون جلساتهم بأنفسهم.",
        image: photos[2],
        href: "#",
      },
      {
        name: "يوسف كريم",
        designation: "منظمة شريكة",
        quote:
          "موثوقون وصريحون في المفاضلات ودائماً في الموعد. من النادر أن تجد شريكاً يجعل العمل أخفّ.",
        image: photos[3],
        href: "#",
      },
    ],
  },
}
