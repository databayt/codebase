import type { Team02Dictionary } from "@/registry/bases/base/blocks/team-02/components/team-02"

export const dictionary: Record<"en" | "ar", Team02Dictionary> = {
  en: {
    title: "Guides who know the ridge",
    subtitle: "Small groups, steady pace, and someone who has walked it in every weather.",
    viewAll: { label: "Meet all guides", href: "#" },
    tours: "tours led",
    perDay: "daily rate",
    profile: "See profile",
    guides: [
      { id: "karim", initials: "KN", name: "Karim Nader", role: "Lead mountain guide", place: "North valley", badge: "Winter certified", tours: 412, rate: 180, tags: ["Ridge walks", "Snow"], href: "#" },
      { id: "hana", initials: "HS", name: "Hana Saab", role: "Trekking guide", place: "Cedar pass", badge: "First responder", tours: 267, rate: 140, tags: ["Multi-day", "Camping"], href: "#" },
      { id: "yousef", initials: "YM", name: "Yousef Malik", role: "Climbing instructor", place: "Red cliffs", badge: "Rope access", tours: 338, rate: 165, tags: ["Climbing", "Beginners"], href: "#" },
      { id: "dalia", initials: "DR", name: "Dalia Rahal", role: "Nature guide", place: "Lake district", badge: "First responder", tours: 195, rate: 120, tags: ["Birdlife", "Gentle routes"], href: "#" },
      { id: "fadi", initials: "FH", name: "Fadi Haddad", role: "High route guide", place: "Summit hut", badge: "Winter certified", tours: 521, rate: 210, tags: ["Summits", "Navigation"], href: "#" },
      { id: "rima", initials: "RA", name: "Rima Awad", role: "Trail guide", place: "Old terraces", badge: "Mountain rescue", tours: 148, rate: 110, tags: ["Day hikes", "History"], href: "#" },
    ],
  },
  ar: {
    title: "أدلّاء يعرفون القمم",
    subtitle: "مجموعات صغيرة، وخطى هادئة، ودليل مشى الدرب في كل طقس.",
    viewAll: { label: "تعرّف على كل الأدلّاء", href: "#" },
    tours: "رحلة قادها",
    perDay: "لليوم الواحد",
    profile: "تفاصيل الدليل",
    guides: [
      { id: "karim", initials: "ك ن", name: "كريم نادر", role: "كبير أدلّاء الجبل", place: "الوادي الشمالي", badge: "معتمد شتاءً", tours: 412, rate: 180, tags: ["الحواف", "الثلج"], href: "#" },
      { id: "hana", initials: "هـ ص", name: "هناء صعب", role: "دليلة مسير", place: "ممر الأرز", badge: "إسعاف أولي", tours: 267, rate: 140, tags: ["عدة أيام", "تخييم"], href: "#" },
      { id: "yousef", initials: "ي م", name: "يوسف مالك", role: "مدرّب تسلق", place: "الجروف الحمراء", badge: "العمل بالحبال", tours: 338, rate: 165, tags: ["تسلق", "مبتدئون"], href: "#" },
      { id: "dalia", initials: "د ر", name: "داليا رحال", role: "دليلة طبيعة", place: "منطقة البحيرة", badge: "إسعاف أولي", tours: 195, rate: 120, tags: ["الطيور", "دروب سهلة"], href: "#" },
      { id: "fadi", initials: "ف ح", name: "فادي حداد", role: "دليل المسارات العالية", place: "كوخ القمة", badge: "معتمد شتاءً", tours: 521, rate: 210, tags: ["القمم", "الملاحة"], href: "#" },
      { id: "rima", initials: "ر ع", name: "ريما عوض", role: "دليلة دروب", place: "المدرّجات القديمة", badge: "إنقاذ جبلي", tours: 148, rate: 110, tags: ["جولات يومية", "التاريخ"], href: "#" },
    ],
  },
}
