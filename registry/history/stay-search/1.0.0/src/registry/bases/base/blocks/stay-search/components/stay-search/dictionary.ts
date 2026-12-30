export type StayLang = "en" | "ar"

/** Forms by plural category; `{n}` is replaced by the number. */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }

export type StayStrings = {
  searchLabel: string
  where: string
  wherePlaceholder: string
  checkIn: string
  checkOut: string
  guests: string
  search: string
  needBoth: string
  badOrder: string
  past: string
  filters: string
  clear: string
  price: string
  min: string
  max: string
  apply: string
  badPrice: string
  badRange: string
  type: string
  bedrooms: string
  any: string
  amenities: string
  sort: string
  sorts: Record<"recommended" | "priceLow" | "priceHigh" | "rating", string>
  results: string
  found: Plural
  searching: string
  none: string
  noneHint: string
  failed: string
  retry: string
  more: string
  loadingMore: string
  moreFailed: string
  perNight: string
  /** {price} and {nights} are replaced. */
  totalFor: string
  nights: Plural
  rooms: Plural
  sleeps: Plural
  rating: string
  noPhoto: string
  /** {name} is replaced. */
  save: string
  unsave: string
  saveFailed: string
  previousPhoto: string
  nextPhoto: string
  map: string
}

export function plural(forms: Plural, n: number, lang: StayLang) {
  return (forms[new Intl.PluralRules(lang).select(n)] ?? forms.other).replace("{n}", String(n))
}

export const STAY_DICTIONARY: Record<StayLang, StayStrings> = {
  en: {
    searchLabel: "Find a place to stay",
    where: "Where",
    wherePlaceholder: "Town or neighbourhood",
    checkIn: "Arrive",
    checkOut: "Leave",
    guests: "Guests",
    search: "Search",
    needBoth: "Give both days, or leave both empty.",
    badOrder: "The day you leave must come after the day you arrive.",
    past: "That arrival day has already passed.",
    filters: "Filters",
    clear: "Clear filters",
    price: "Price per night",
    min: "Lowest",
    max: "Highest",
    apply: "Apply price",
    badPrice: "Write the price in digits, such as 80 or 12.50.",
    badRange: "The highest price is below the lowest.",
    type: "Kind of place",
    bedrooms: "Bedrooms",
    any: "Any",
    amenities: "Must have",
    sort: "Sort by",
    sorts: {
      recommended: "Our suggestion",
      priceLow: "Price, low to high",
      priceHigh: "Price, high to low",
      rating: "Best rated",
    },
    results: "Places",
    found: { one: "{n} place", other: "{n} places" },
    searching: "Searching",
    none: "Nothing matches this search",
    noneHint: "Try other days, fewer filters or a wider area.",
    failed: "The search did not work.",
    retry: "Try again",
    more: "Show more",
    loadingMore: "Loading more",
    moreFailed: "The next places did not load.",
    perNight: "a night",
    totalFor: "{price} for {nights}",
    nights: { one: "{n} night", other: "{n} nights" },
    rooms: { one: "{n} bedroom", other: "{n} bedrooms" },
    sleeps: { one: "sleeps {n}", other: "sleeps {n}" },
    rating: "Rated",
    noPhoto: "No photo yet",
    save: "Save {name}",
    unsave: "Remove {name} from saved",
    saveFailed: "Your saved list was not changed.",
    previousPhoto: "Previous photo",
    nextPhoto: "Next photo",
    map: "Map",
  },
  ar: {
    searchLabel: "ابحث عن مكان للإقامة",
    where: "الوجهة",
    wherePlaceholder: "مدينة أو حي",
    checkIn: "الوصول",
    checkOut: "المغادرة",
    guests: "عدد الضيوف",
    search: "بحث",
    needBoth: "حدّد اليومين معًا، أو اتركهما فارغين.",
    badOrder: "يجب أن يكون يوم المغادرة بعد يوم الوصول.",
    past: "يوم الوصول الذي اخترته قد مضى.",
    filters: "التصفية",
    clear: "إلغاء التصفية",
    price: "سعر الليلة",
    min: "من",
    max: "إلى",
    apply: "طبّق السعر",
    badPrice: "اكتب السعر بالأرقام، مثل 80 أو 12.50.",
    badRange: "الحد الأعلى للسعر أقل من الحد الأدنى.",
    type: "نوع المكان",
    bedrooms: "غرف النوم",
    any: "أي عدد",
    amenities: "المطلوب توفره",
    sort: "الترتيب",
    sorts: {
      recommended: "حسب ترشيحنا",
      priceLow: "الأقل سعرًا أولًا",
      priceHigh: "الأعلى سعرًا أولًا",
      rating: "الأعلى تقييمًا",
    },
    results: "الأماكن",
    found: {
      zero: "لا أماكن",
      one: "مكان واحد",
      two: "مكانان",
      few: "{n} أماكن",
      many: "{n} مكانًا",
      other: "{n} مكان",
    },
    searching: "جارٍ البحث",
    none: "لا توجد نتائج تطابق بحثك",
    noneHint: "جرّب أيامًا أخرى أو خفّف التصفية أو وسّع المنطقة.",
    failed: "تعذّر إجراء البحث.",
    retry: "أعد المحاولة",
    more: "عرض المزيد",
    loadingMore: "جارٍ تحميل المزيد",
    moreFailed: "تعذّر تحميل بقية الأماكن.",
    perNight: "لليلة",
    totalFor: "{price} مقابل {nights}",
    nights: {
      one: "ليلة واحدة",
      two: "ليلتين",
      few: "{n} ليالٍ",
      many: "{n} ليلة",
      other: "{n} ليلة",
    },
    rooms: {
      one: "غرفة نوم واحدة",
      two: "غرفتا نوم",
      few: "{n} غرف نوم",
      many: "{n} غرفة نوم",
      other: "{n} غرفة نوم",
    },
    sleeps: {
      one: "يتسع لضيف واحد",
      two: "يتسع لضيفين",
      few: "يتسع لعدد {n} ضيوف",
      other: "يتسع لعدد {n} ضيفًا",
    },
    rating: "التقييم",
    noPhoto: "لا توجد صورة بعد",
    save: "احفظ {name}",
    unsave: "أزل {name} من المحفوظات",
    saveFailed: "لم تتغيّر قائمة محفوظاتك.",
    previousPhoto: "الصورة السابقة",
    nextPhoto: "الصورة التالية",
    map: "الخريطة",
  },
}
