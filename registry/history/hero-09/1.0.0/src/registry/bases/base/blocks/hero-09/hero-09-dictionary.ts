import { type HeroDictionary } from "@/registry/bases/base/blocks/hero-09/components/hero-09"

export const dictionary: Record<"en" | "ar", HeroDictionary> = {
  en: {
    badge: { label: "Community first", href: "#community" },
    title: "Building something worth belonging to",
    lead: "We are a community-led organization that brings people together around shared values, practical ideas and the patience to see them through. Join us and help shape what comes next.",
    primary: { label: "Get involved", href: "#join" },
    secondary: { label: "Learn more", href: "#about" },
  },
  ar: {
    badge: { label: "المجتمع أولاً", href: "#community" },
    title: "نبني ما يستحق أن ننتمي إليه",
    lead: "نحن منظمة يقودها المجتمع، تجمع الناس حول قيم مشتركة وأفكار عملية وصبر على تحقيقها. انضم إلينا وشارك في صناعة ما هو قادم.",
    primary: { label: "شارك معنا", href: "#join" },
    secondary: { label: "اعرف أكثر", href: "#about" },
  },
}
