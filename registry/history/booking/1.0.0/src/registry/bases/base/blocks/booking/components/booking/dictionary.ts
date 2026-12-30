export type BookingLang = "en" | "ar"

export type BookingStrings = {
  /** {n} and {total} are replaced. */
  position: string
  timeStep: string
  detailsStep: string
  reviewStep: string
  resource: string
  none: string
  day: string
  previousMonth: string
  nextMonth: string
  time: string
  /** {zone} is replaced. */
  zone: string
  pickDay: string
  loading: string
  /** {n} is replaced. */
  found: string
  noSlots: string
  loadFailed: string
  retry: string
  continue: string
  back: string
  name: string
  email: string
  phone: string
  contactHint: string
  note: string
  optional: string
  needName: string
  needContact: string
  badEmail: string
  badPhone: string
  price: string
  noPayment: string
  confirm: string
  confirming: string
  failed: string
  taken: string
  doneTitle: string
  /** {ref} is replaced. */
  reference: string
  again: string
}

export const BOOKING_DICTIONARY: Record<BookingLang, BookingStrings> = {
  en: {
    position: "Step {n} of {total}",
    timeStep: "Choose a time",
    detailsStep: "Your details",
    reviewStep: "Check and confirm",
    resource: "What would you like to book?",
    none: "There is nothing to book yet.",
    day: "Day",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    time: "Time",
    zone: "Times are shown in {zone}.",
    pickDay: "Choose a day to see the free times.",
    loading: "Loading times…",
    found: "Free times: {n}",
    noSlots: "No free times on this day. Try another one.",
    loadFailed: "The times could not be loaded.",
    retry: "Try again",
    continue: "Continue",
    back: "Back",
    name: "Name",
    email: "Email",
    phone: "Phone",
    contactHint: "Give an email, a phone number, or both.",
    note: "Note",
    optional: "optional",
    needName: "Enter your name.",
    needContact: "Enter an email or a phone number.",
    badEmail: "This email address is not complete.",
    badPhone: "This phone number is not complete.",
    price: "Price",
    noPayment: "Nothing is charged now.",
    confirm: "Confirm booking",
    confirming: "Confirming…",
    failed: "The booking did not go through. Your details are still here, so try again.",
    taken: "That time was just taken. Choose another one. Your details are still here.",
    doneTitle: "Booking confirmed",
    reference: "Reference: {ref}",
    again: "Book another time",
  },
  ar: {
    position: "الخطوة {n} من {total}",
    timeStep: "اختر الموعد",
    detailsStep: "بياناتك",
    reviewStep: "راجِع ثم أكّد",
    resource: "ماذا تريد أن تحجز؟",
    none: "لا يوجد ما يمكن حجزه بعد.",
    day: "اليوم",
    previousMonth: "الشهر السابق",
    nextMonth: "الشهر التالي",
    time: "الوقت",
    zone: "الأوقات معروضة حسب {zone}.",
    pickDay: "اختر يومًا لتظهر الأوقات المتاحة.",
    loading: "جارٍ تحميل الأوقات…",
    found: "الأوقات المتاحة: {n}",
    noSlots: "لا توجد أوقات متاحة في هذا اليوم. جرّب يومًا آخر.",
    loadFailed: "تعذّر تحميل الأوقات.",
    retry: "أعد المحاولة",
    continue: "متابعة",
    back: "رجوع",
    name: "الاسم",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    contactHint: "اكتب بريدك أو رقم هاتفك، أو كليهما.",
    note: "ملاحظة",
    optional: "اختياري",
    needName: "اكتب اسمك.",
    needContact: "اكتب بريدًا إلكترونيًا أو رقم هاتف.",
    badEmail: "عنوان البريد غير مكتمل.",
    badPhone: "رقم الهاتف غير مكتمل.",
    price: "السعر",
    noPayment: "لا يُخصم أي مبلغ الآن.",
    confirm: "تأكيد الحجز",
    confirming: "جارٍ التأكيد…",
    failed: "لم يتم الحجز. بياناتك محفوظة، فأعد المحاولة.",
    taken: "حُجز هذا الموعد للتو. اختر موعدًا آخر، وبياناتك محفوظة.",
    doneTitle: "تم تأكيد الحجز",
    reference: "رقم الحجز: {ref}",
    again: "احجز موعدًا آخر",
  },
}
