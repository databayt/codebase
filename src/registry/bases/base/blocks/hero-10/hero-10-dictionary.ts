import type {
  Hero10Dictionary,
  Hero10Profile,
} from "@/registry/bases/base/blocks/hero-10/components/hero-10"

const profiles = (rows: [string, string, string][]): Hero10Profile[] =>
  rows.map(([role, offer, tag]) => ({ role, offer, tag }))

export const dictionary: Record<"en" | "ar", Hero10Dictionary> = {
  en: {
    eyebrow: "A page for independent work",
    title: "Everything you offer, on one link",
    description:
      "Share sessions, downloads and classes from a single page that you can set up in an afternoon.",
    claim: {
      label: "Choose your page address",
      prefix: "example.com/",
      placeholder: "your-name",
      button: "Claim your link",
      hint: "Letters, numbers, dots and dashes.",
      required: "Type the address you would like first.",
      success: "You asked for {handle}.",
    },
    profilesLabel: "Example pages",
    pause: "Pause motion",
    profiles: profiles([
      ["Language tutor", "Weekly conversation practice", "Live sessions"],
      ["Illustrator", "Brush sets and texture packs", "Downloads"],
      ["Fitness coach", "Plans built around your week", "Coaching"],
      ["Recipe writer", "Seasonal cooking booklets", "E-book"],
      ["Career mentor", "CV reviews and mock interviews", "One to one"],
      ["Music teacher", "Beginner guitar course", "Course"],
      ["Photographer", "Editing presets and critiques", "Downloads"],
      ["Study coach", "Exam planning in small groups", "Group class"],
    ]),
  },
  ar: {
    eyebrow: "صفحة لأصحاب العمل المستقل",
    title: "كل ما تقدّمه في رابط واحد",
    description:
      "شارك جلساتك وملفاتك ودوراتك من صفحة واحدة تجهّزها في ساعات قليلة.",
    claim: {
      label: "اختر عنوان صفحتك",
      prefix: "example.com/",
      placeholder: "your-name",
      button: "احجز رابطك",
      hint: "حروف إنجليزية وأرقام ونقاط وشرطات.",
      required: "اكتب العنوان الذي تريده أولًا.",
      success: "طلبت العنوان {handle}.",
    },
    profilesLabel: "أمثلة على الصفحات",
    pause: "إيقاف الحركة",
    profiles: profiles([
      ["مدرّس لغات", "تدريب أسبوعي على المحادثة", "جلسات مباشرة"],
      ["رسّامة", "فرش رقمية وخامات جاهزة", "ملفات للتنزيل"],
      ["مدرب لياقة", "خطط تناسب أسبوعك", "متابعة"],
      ["كاتبة وصفات", "كتيّبات طبخ موسمية", "كتاب رقمي"],
      ["مرشد مهني", "مراجعة السيرة ومقابلات تجريبية", "جلسة فردية"],
      ["معلّم موسيقى", "دورة الجيتار للمبتدئين", "دورة"],
      ["مصوّرة", "قوالب تعديل وملاحظات على صورك", "ملفات للتنزيل"],
      ["مرشدة دراسية", "تخطيط للامتحانات في مجموعات", "حصة جماعية"],
    ]),
  },
}
