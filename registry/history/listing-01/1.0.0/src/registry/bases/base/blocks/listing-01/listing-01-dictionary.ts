import { type ListingDictionary } from "@/registry/bases/base/blocks/listing-01/components/listing-01"

/** Drawn stand-in for a photo: a wall, a floor, a window and one piece of furniture. */
const art = (n: number) => {
  const hue = (n * 47) % 360
  const x = 70 + ((n * 83) % 300)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480' preserveAspectRatio='xMidYMid slice'><rect width='640' height='480' fill='hsl(${hue} 30% 82%)'/><rect y='340' width='640' height='140' fill='hsl(${hue} 22% 62%)'/><rect x='${x}' y='70' width='170' height='150' rx='8' fill='hsl(${hue} 60% 93%)'/><rect x='${420 - x / 2}' y='260' width='260' height='120' rx='24' fill='hsl(${hue} 28% 46%)'/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const photos = (alts: string[]) => alts.map((alt, i) => ({ src: art(i + 1), alt }))

export const dictionary: Record<"en" | "ar", ListingDictionary> = {
  en: {
    title: "Sunlit apartment with a garden terrace",
    summary: "Entire apartment · 4 guests · 2 bedrooms · 1 bathroom",
    share: "Share",
    save: "Save",
    saved: "Saved",
    close: "Close",
    sectionsLabel: "Page sections",
    tabs: { photos: "Photos", amenities: "Amenities", reviews: "Reviews", host: "Host" },
    photos: {
      showAll: "Show all photos",
      all: "All photos",
      items: photos(["Living room", "Kitchen", "Bedroom", "Terrace", "Bathroom", "Dining table"]),
    },
    hostLine: { title: "Hosted by Noor", detail: "Three years hosting" },
    highlights: [
      { icon: "checkin", title: "Self check-in", description: "Let yourself in with a key safe." },
      { icon: "location", title: "Walkable area", description: "Markets and cafés are a few minutes away." },
      { icon: "clean", title: "Carefully cleaned", description: "Recent guests praised how tidy it was." },
    ],
    description:
      "A calm second-floor apartment with tall windows and a shaded terrace. Cook in a full kitchen, work at a proper desk and sleep on the quiet side of the building.",
    sleeping: {
      title: "Where you will sleep",
      rooms: [
        { name: "Bedroom 1", beds: "1 double bed" },
        { name: "Bedroom 2", beds: "2 single beds" },
        { name: "Living room", beds: "1 sofa bed" },
      ],
    },
    amenities: {
      title: "Amenities included",
      showAll: "Show all amenities",
      items: [
        { icon: "wifi", label: "Fast wifi" },
        { icon: "kitchen", label: "Full kitchen" },
        { icon: "air", label: "Air conditioning" },
        { icon: "washer", label: "Washing machine" },
        { icon: "workspace", label: "Dedicated workspace" },
        { icon: "parking", label: "Free parking" },
        { icon: "tv", label: "Television" },
        { icon: "pool", label: "Shared pool" },
      ],
    },
    calendar: {
      empty: "Select dates",
      hint: "Add your dates to see the exact price",
      clear: "Clear dates",
      nights: { one: "{count} night", other: "{count} nights" },
    },
    price: { currency: "USD", nightly: 80, cleaning: 25, serviceRate: 0.1 },
    reserve: {
      perNight: "per night",
      from: "Check-in",
      to: "Checkout",
      addDate: "Add date",
      guests: "Guests",
      fewer: "Fewer guests",
      more: "More guests",
      maxGuests: 4,
      action: "Reserve",
      check: "Check availability",
      cleaning: "Cleaning fee",
      service: "Service fee",
      total: "Total",
    },
    reviews: {
      title: "Reviews",
      score: "4.9",
      badge: "Top rated",
      summary: "Guests consistently score this home highly for comfort and accuracy.",
      items: [
        { name: "Sam", date: "November 2026", text: "Quiet, bright and exactly as described. The terrace was our favourite spot." },
        { name: "Lina", date: "October 2026", text: "Check-in was easy and the kitchen had everything we needed." },
        { name: "Omar", date: "September 2026", text: "Great location for walking. We would stay again." },
        { name: "Maya", date: "August 2026", text: "Comfortable beds and quick replies from the host." },
      ],
    },
    host: {
      title: "Meet your host",
      name: "Noor",
      about: "I enjoy helping guests settle in, and I am happy to suggest where to eat and what to see nearby.",
      contact: "Message host",
      stats: [
        { value: "128", label: "Reviews" },
        { value: "4.9", label: "Rating" },
        { value: "3", label: "Years hosting" },
      ],
    },
    things: {
      title: "Before you book",
      columns: [
        { title: "Staying here", rows: ["Arrive from 3 in the afternoon", "Leave by 11 in the morning", "4 guests maximum"] },
        { title: "Safety", rows: ["Smoke alarm", "First aid kit", "Stairs to the entrance"] },
        { title: "Cancellation", rows: ["Free cancellation for 48 hours.", "After that, the first night is not refunded."] },
      ],
    },
  },
  ar: {
    title: "شقة مشمسة بشرفة مطلة على حديقة",
    summary: "شقة كاملة · 4 ضيوف · غرفتا نوم · حمّام واحد",
    share: "مشاركة",
    save: "حفظ",
    saved: "محفوظ",
    close: "إغلاق",
    sectionsLabel: "أقسام الصفحة",
    tabs: { photos: "الصور", amenities: "المرافق", reviews: "التقييمات", host: "المضيف" },
    photos: {
      showAll: "عرض كل الصور",
      all: "كل الصور",
      items: photos(["غرفة المعيشة", "المطبخ", "غرفة النوم", "الشرفة", "الحمّام", "طاولة الطعام"]),
    },
    hostLine: { title: "بضيافة نور", detail: "ثلاث سنوات في الاستضافة" },
    highlights: [
      { icon: "checkin", title: "دخول ذاتي", description: "ادخل بنفسك باستخدام صندوق المفاتيح." },
      { icon: "location", title: "منطقة مناسبة للمشي", description: "الأسواق والمقاهي على بعد دقائق." },
      { icon: "clean", title: "نظافة بعناية", description: "أشاد الضيوف مؤخرًا بترتيب المكان." },
    ],
    description:
      "شقة هادئة في الطابق الثاني بنوافذ عالية وشرفة مظللة. اطبخ في مطبخ متكامل، واعمل على مكتب مريح، ونم في الجانب الهادئ من المبنى.",
    sleeping: {
      title: "أين ستنام",
      rooms: [
        { name: "غرفة النوم 1", beds: "سرير مزدوج" },
        { name: "غرفة النوم 2", beds: "سريران فرديان" },
        { name: "غرفة المعيشة", beds: "أريكة سرير" },
      ],
    },
    amenities: {
      title: "المرافق المتوفرة",
      showAll: "عرض كل المرافق",
      items: [
        { icon: "wifi", label: "إنترنت سريع" },
        { icon: "kitchen", label: "مطبخ متكامل" },
        { icon: "air", label: "تكييف هواء" },
        { icon: "washer", label: "غسالة ملابس" },
        { icon: "workspace", label: "مساحة مخصصة للعمل" },
        { icon: "parking", label: "موقف مجاني" },
        { icon: "tv", label: "تلفاز" },
        { icon: "pool", label: "مسبح مشترك" },
      ],
    },
    calendar: {
      empty: "اختر التواريخ",
      hint: "أضف تواريخك لمعرفة السعر بدقة",
      clear: "مسح التواريخ",
      nights: { one: "ليلة واحدة", two: "ليلتان", few: "{count} ليالٍ", many: "{count} ليلة", other: "{count} ليلة" },
    },
    price: { currency: "USD", nightly: 80, cleaning: 25, serviceRate: 0.1 },
    reserve: {
      perNight: "لليلة",
      from: "الوصول",
      to: "المغادرة",
      addDate: "أضف التاريخ",
      guests: "الضيوف",
      fewer: "إنقاص الضيوف",
      more: "زيادة الضيوف",
      maxGuests: 4,
      action: "احجز",
      check: "تحقق من التوفر",
      cleaning: "رسوم التنظيف",
      service: "رسوم الخدمة",
      total: "الإجمالي",
    },
    reviews: {
      title: "التقييمات",
      score: "4.9",
      badge: "تقييم ممتاز",
      summary: "يمنح الضيوف هذا البيت درجات عالية في الراحة ومطابقة الوصف.",
      items: [
        { name: "سامي", date: "نوفمبر 2026", text: "هادئة ومضيئة ومطابقة للوصف تمامًا. كانت الشرفة أجمل ما فيها." },
        { name: "لينا", date: "أكتوبر 2026", text: "الدخول كان سهلًا، ووجدنا في المطبخ كل ما نحتاجه." },
        { name: "عمر", date: "سبتمبر 2026", text: "موقع ممتاز للتجول سيرًا. سنعود إليها بالتأكيد." },
        { name: "مايا", date: "أغسطس 2026", text: "أسرّة مريحة وردود سريعة من المضيف." },
      ],
    },
    host: {
      title: "تعرّف على مضيفك",
      name: "نور",
      about: "يسعدني أن أساعد الضيوف على الاستقرار، وأن أقترح عليهم أين يأكلون وماذا يزورون في الجوار.",
      contact: "راسل المضيف",
      stats: [
        { value: "128", label: "تقييمًا" },
        { value: "4.9", label: "متوسط التقييم" },
        { value: "3", label: "سنوات استضافة" },
      ],
    },
    things: {
      title: "قبل أن تحجز",
      columns: [
        { title: "قواعد المنزل", rows: ["الوصول بعد الثالثة عصرًا", "المغادرة قبل الحادية عشرة صباحًا", "4 ضيوف كحد أقصى"] },
        { title: "السلامة", rows: ["جهاز إنذار للدخان", "حقيبة إسعافات أولية", "درج يؤدي إلى المدخل"] },
        { title: "الإلغاء", rows: ["إلغاء مجاني خلال 48 ساعة.", "بعد ذلك لا تُسترد قيمة الليلة الأولى."] },
      ],
    },
  },
}
