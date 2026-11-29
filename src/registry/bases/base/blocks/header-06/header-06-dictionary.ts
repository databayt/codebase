import { type Header06Dictionary } from "@/registry/bases/base/blocks/header-06/components/header-06"

export const dictionary: Record<"en" | "ar", Header06Dictionary> = {
  en: {
    brand: { name: "Databayt", href: "#" },
    navLabel: "Main",
    links: [
      { label: "About", href: "#", current: true },
      { label: "Design", href: "#services" },
      { label: "Pricing", href: "#pricing" },
      { label: "Blog", href: "#blog" },
    ],
    language: {
      label: "Switch language",
      name: "العربية",
      href: "/ar",
      lang: "ar",
    },
    theme: { label: "Toggle theme" },
    action: { label: "Login", href: "#login" },
    menu: {
      label: "Menu",
      open: "Open menu",
      close: "Close menu",
      home: "Home",
      settings: "Settings",
    },
  },
  ar: {
    brand: { name: "داتابيت", href: "#" },
    navLabel: "التنقل الرئيسي",
    links: [
      { label: "حول", href: "#", current: true },
      { label: "التصميم", href: "#services" },
      { label: "التسعير", href: "#pricing" },
      { label: "المدونة", href: "#blog" },
    ],
    language: {
      label: "تغيير اللغة",
      name: "English",
      href: "/en",
      lang: "en",
    },
    theme: { label: "تبديل المظهر" },
    action: { label: "دخول", href: "#login" },
    menu: {
      label: "القائمة",
      open: "فتح القائمة",
      close: "إغلاق القائمة",
      home: "الرئيسية",
      settings: "الإعدادات",
    },
  },
}
