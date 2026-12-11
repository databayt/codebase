import { type ContactDictionary } from "@/registry/bases/base/blocks/contact-02/components/contact-02"

const img = (id: string, w = 900, h = 600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=70`

const maps = {
  main: img("photo-1524661135-423995f22d0b"),
  harbor: img("photo-1569336415962-a4bd9f69cd83"),
}

const people = {
  a: img("photo-1573496359142-b8d87734a5a2", 160, 160),
  b: img("photo-1507003211169-0a1dd7228f2d", 160, 160),
  c: img("photo-1580489944761-15a19d654956", 160, 160),
  d: img("photo-1500648767791-00dcc994a43e", 160, 160),
}

export const dictionary: Record<"en" | "ar", ContactDictionary> = {
  en: {
    eyebrow: "Contact",
    title: "Come say hello",
    lead: "Visit one of our offices, reach the right person directly, or stay in the loop by email and social.",
    offices: {
      title: "Our offices",
      mapAlt: "Map of",
      directions: "Get directions",
      items: [
        {
          id: "central",
          city: "Central City",
          address: ["100 Market Street, Suite 300", "Central District"],
          phone: "+1 (555) 010-2030",
          hours: "Daily, 4 pm to 10 pm",
          mapImage: maps.main,
          directionsHref: "https://maps.google.com",
        },
        {
          id: "harbor",
          city: "Harbor Town",
          address: ["22 Quay Road", "Next to the old ferry stop"],
          phone: "+1 (555) 010-4050",
          hours: "Sunday to Thursday, 9 am to 5 pm",
          mapImage: maps.harbor,
          directionsHref: "https://maps.google.com",
        },
      ],
    },
    team: {
      title: "People to reach",
      emailLabel: "Email",
      callLabel: "Call",
      items: [
        { name: "Sara Haddad", role: "Director", email: "sara@example.com", phone: "+1 555 010 1001", image: people.a },
        { name: "Omar Nasser", role: "Programs", email: "omar@example.com", phone: "+1 555 010 1002", image: people.b },
        { name: "Lina Farouk", role: "Community", email: "lina@example.com", phone: "+1 555 010 1003", image: people.c },
        { name: "Yusuf Karim", role: "Media", email: "yusuf@example.com", phone: "+1 555 010 1004", image: people.d },
      ],
    },
    newsletter: {
      title: "Subscribe to our newsletter",
      emailLabel: "Email address",
      placeholder: "you@example.com",
      submit: "Subscribe",
      success: "Thanks, you are on the list.",
    },
    social: {
      title: "Follow us",
      items: [
        { label: "Facebook", href: "#" },
        { label: "Instagram", href: "#" },
        { label: "YouTube", href: "#" },
        { label: "X", href: "#" },
        { label: "Telegram", href: "#" },
      ],
    },
  },
  ar: {
    eyebrow: "اتصل بنا",
    title: "تفضّلوا بالزيارة",
    lead: "زوروا أحد مكاتبنا، أو تواصلوا مباشرة مع الشخص المناسب، أو ابقوا على اطلاع عبر البريد والمنصات الاجتماعية.",
    offices: {
      title: "مكاتبنا",
      mapAlt: "خريطة",
      directions: "احصل على الاتجاهات",
      items: [
        {
          id: "central",
          city: "المدينة المركزية",
          address: ["100 شارع السوق، مكتب 300", "الحي المركزي"],
          phone: "+1 (555) 010-2030",
          hours: "يومياً من 4 إلى 10 مساءً",
          mapImage: maps.main,
          directionsHref: "https://maps.google.com",
        },
        {
          id: "harbor",
          city: "بلدة الميناء",
          address: ["22 طريق الرصيف", "بجوار موقف العبّارة القديم"],
          phone: "+1 (555) 010-4050",
          hours: "الأحد إلى الخميس من 9 صباحاً إلى 5 مساءً",
          mapImage: maps.harbor,
          directionsHref: "https://maps.google.com",
        },
      ],
    },
    team: {
      title: "أشخاص للتواصل",
      emailLabel: "راسل",
      callLabel: "اتصل بـ",
      items: [
        { name: "سارة حداد", role: "المديرة", email: "sara@example.com", phone: "+1 555 010 1001", image: people.a },
        { name: "عمر ناصر", role: "البرامج", email: "omar@example.com", phone: "+1 555 010 1002", image: people.b },
        { name: "لينا فاروق", role: "المجتمع", email: "lina@example.com", phone: "+1 555 010 1003", image: people.c },
        { name: "يوسف كريم", role: "الإعلام", email: "yusuf@example.com", phone: "+1 555 010 1004", image: people.d },
      ],
    },
    newsletter: {
      title: "اشترك في نشرتنا البريدية",
      emailLabel: "البريد الإلكتروني",
      placeholder: "you@example.com",
      submit: "اشترك",
      success: "شكراً لك، تمت إضافتك إلى القائمة.",
    },
    social: {
      title: "تابعنا",
      items: [
        { label: "فيسبوك", href: "#" },
        { label: "إنستغرام", href: "#" },
        { label: "يوتيوب", href: "#" },
        { label: "إكس", href: "#" },
        { label: "تيليغرام", href: "#" },
      ],
    },
  },
}
