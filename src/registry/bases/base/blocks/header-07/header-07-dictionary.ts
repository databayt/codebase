import { type Header07Dictionary } from "@/registry/bases/base/blocks/header-07/components/header-07"

export const dictionary: Record<"en" | "ar", Header07Dictionary> = {
  en: {
    brand: { name: "Platform", href: "#" },
    navLabel: "Main",
    links: [
      { label: "Overview", href: "#", current: true },
      { label: "Papers", href: "#papers" },
      { label: "Videos", href: "#videos" },
      { label: "Events", href: "#events" },
      { label: "Reports", href: "#reports", disabled: true },
    ],
    theme: { label: "Toggle theme" },
    action: { label: "Sign in", href: "#signin" },
    menu: { label: "Menu", description: "Site navigation and settings" },
  },
  ar: {
    brand: { name: "المنصة", href: "#" },
    navLabel: "التنقل الرئيسي",
    links: [
      { label: "نظرة عامة", href: "#", current: true },
      { label: "الأوراق", href: "#papers" },
      { label: "الفيديوهات", href: "#videos" },
      { label: "الفعاليات", href: "#events" },
      { label: "التقارير", href: "#reports", disabled: true },
    ],
    theme: { label: "تبديل المظهر" },
    action: { label: "تسجيل الدخول", href: "#signin" },
    menu: { label: "القائمة", description: "التنقل في الموقع والإعدادات" },
  },
}
