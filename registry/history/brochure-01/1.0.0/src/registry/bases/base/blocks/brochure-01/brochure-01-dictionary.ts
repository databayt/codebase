import { type Brochure01Dictionary } from "@/registry/bases/base/blocks/brochure-01/components/brochure-01"

export const dictionary: Record<"en" | "ar", Brochure01Dictionary> = {
  en: {
    title: "Tri-fold brochure",
    hint: "Two A4 landscape sheets. Print double-sided, flipping on the short edge.",
    print: "Print",
    outside: "Outside of the brochure",
    inside: "Inside of the brochure",
    impact: {
      title: "What changes here",
      items: [
        "A first place to try an idea",
        "Neighbours who know each other",
        "Skills passed from one person to the next",
        "Young people finding their direction",
        "Room for local makers to show work",
      ],
    },
    vision: {
      title: "Our vision",
      body: "A town where anyone can learn, make and belong close to home.",
    },
    partner: {
      title: "Work with us",
      body: "Schools, businesses and residents help us keep the doors open and the programme free where it matters.",
      areasTitle: "Ways to take part",
      areas: ["Host a workshop", "Sponsor a season", "Lend tools or space", "Volunteer a few hours"],
    },
    connect: {
      title: "Get in touch",
      lines: ["Your street address", "Your phone number", "hello@example.org", "example.org"],
      scan: "Scan to visit",
    },
    cover: {
      name: "The Learning House",
      badge: "Open to everyone",
      headline: "Learn it, make it,",
      accent: "share it",
      kind: "A community studio for workshops, study and shared projects.",
    },
    story: {
      title: "Our",
      accent: "story",
      paragraphs: [
        "It began with a borrowed room and a handful of evening classes.",
        "Today it is a studio where people of every age come to practise, ask and help.",
      ],
      quote: "The best way to learn something is beside someone who enjoys it.",
    },
    response: {
      title: "How we",
      accent: "help",
      items: [
        { title: "Open classes", body: "Short, practical sessions in digital, craft and language skills." },
        { title: "Guidance", body: "One-to-one time to plan a project or a next step." },
        { title: "Partnerships", body: "Joint programmes with schools and local groups." },
        { title: "Shared desks", body: "A calm place to study or work during the week." },
      ],
    },
    offers: {
      title: "Use the",
      accent: "space",
      lead: "Rooms and equipment for your next gathering.",
      items: [
        { title: "Workshop room", body: "Tables and tools for twenty." },
        { title: "Meeting corner", body: "Quiet talks and small teams." },
        { title: "Recording booth", body: "Voice and video, simply set up." },
        { title: "Event hall", body: "Showcases, fairs and film nights." },
      ],
    },
  },
  ar: {
    title: "كتيّب ثلاثي الطي",
    hint: "ورقتان بمقاس A4 أفقي. اطبع على الوجهين مع القلب على الحافة القصيرة.",
    print: "طباعة",
    outside: "الوجه الخارجي للكتيّب",
    inside: "الوجه الداخلي للكتيّب",
    impact: {
      title: "ما الذي يتغير هنا",
      items: [
        "مكان أول لتجربة فكرتك",
        "جيران يعرف بعضهم بعضًا",
        "مهارات تنتقل من شخص إلى آخر",
        "شباب يجدون وجهتهم",
        "مساحة يعرض فيها صنّاع الحي أعمالهم",
      ],
    },
    vision: {
      title: "رؤيتنا",
      body: "مدينة يتعلم فيها الجميع ويصنعون وينتمون قرب بيوتهم.",
    },
    partner: {
      title: "شاركنا العمل",
      body: "تساعدنا المدارس والمنشآت والسكان على إبقاء الأبواب مفتوحة والبرامج الأساسية مجانية.",
      areasTitle: "طرق المشاركة",
      areas: ["استضف ورشة", "ارعَ موسمًا", "أعرنا أدوات أو مكانًا", "تطوّع ببضع ساعات"],
    },
    connect: {
      title: "تواصل معنا",
      lines: ["عنوان الشارع هنا", "رقم الهاتف هنا", "hello@example.org", "example.org"],
      scan: "امسح الرمز للزيارة",
    },
    cover: {
      name: "بيت التعلّم",
      badge: "مفتوح للجميع",
      headline: "تعلّم، واصنع،",
      accent: "وشارِك",
      kind: "استوديو أهلي للورش والمذاكرة والمشاريع المشتركة.",
    },
    story: {
      title: "حكاية",
      accent: "البيت",
      paragraphs: [
        "بدأ الأمر بغرفة مستعارة وبضعة دروس مسائية.",
        "واليوم صار استوديو يأتيه الناس من كل الأعمار ليتدرّبوا ويسألوا ويساعدوا.",
      ],
      quote: "أفضل طريقة لتتعلم شيئًا أن تجلس بجوار من يحبه.",
    },
    response: {
      title: "كيف",
      accent: "نساعد",
      items: [
        { title: "دروس مفتوحة", body: "جلسات قصيرة وعملية في التقنية والحِرف واللغات." },
        { title: "إرشاد", body: "لقاء فردي للتخطيط لمشروع أو لخطوة قادمة." },
        { title: "شراكات", body: "برامج مشتركة مع المدارس والمبادرات المحلية." },
        { title: "مكاتب مشتركة", body: "مكان هادئ للمذاكرة أو العمل طوال الأسبوع." },
      ],
    },
    offers: {
      title: "استفد من",
      accent: "المكان",
      lead: "قاعات وأدوات للقائك القادم.",
      items: [
        { title: "قاعة الورش", body: "طاولات وأدوات لعشرين شخصًا." },
        { title: "ركن الاجتماعات", body: "للأحاديث الهادئة والفرق الصغيرة." },
        { title: "غرفة التسجيل", body: "صوت وصورة بإعداد بسيط." },
        { title: "صالة الفعاليات", body: "للمعارض والأسواق وليالي الأفلام." },
      ],
    },
  },
}
