export type TicketsLang = "en" | "ar"

export type TicketsStrings = {
  where: string
  when: string
  /** {when} is replaced. */
  yourTime: string
  tickets: string
  free: string
  /** {when} is replaced. */
  opens: string
  /** {when} is replaced. */
  closes: string
  closed: string
  soldOut: string
  checking: string
  allGone: string
  /** {n} is replaced. */
  left: string
  /** {n} is replaced. */
  limit: string
  fewer: string
  more: string
  total: string
  none: string
  continue: string
  holding: string
  holdFailed: string
  gone: string
  details: string
  /** {time} is replaced. */
  heldFor: string
  expired: string
  holdAgain: string
  name: string
  email: string
  phone: string
  optional: string
  /** {type} and {n} are replaced. */
  ticketName: string
  needName: string
  needEmail: string
  badEmail: string
  badPhone: string
  noCharge: string
  back: string
  place: string
  placing: string
  orderFailed: string
  unknown: string
  check: string
  doneTitle: string
  /** {ref} is replaced. */
  order: string
  show: string
  code: string
  /** {code} is replaced. */
  qr: string
  calendar: string
  again: string
}

export const TICKETS_DICTIONARY: Record<TicketsLang, TicketsStrings> = {
  en: {
    where: "Where",
    when: "When",
    yourTime: "Your time: {when}",
    tickets: "Tickets",
    free: "Free",
    opens: "On sale from {when}",
    closes: "On sale until {when}",
    closed: "Sales have closed",
    soldOut: "Sold out",
    checking: "Checking sale times",
    allGone: "Every ticket has been taken.",
    left: "Remaining: {n}",
    limit: "Up to {n} in one order",
    fewer: "One fewer",
    more: "One more",
    total: "Total",
    none: "Choose at least one ticket.",
    continue: "Continue",
    holding: "Holding your tickets",
    holdFailed: "We could not hold the tickets. Your choice is still here.",
    gone: "Some of those tickets have just gone. Check your choice.",
    details: "Your details",
    heldFor: "Held for you for {time}",
    expired: "The hold ran out. What you typed is still here.",
    holdAgain: "Hold them again",
    name: "Your name",
    email: "Email",
    phone: "Phone",
    optional: "optional",
    ticketName: "Name on {type} ticket {n}",
    needName: "Write your name.",
    needEmail: "Write your email so the tickets can reach you.",
    badEmail: "That email address looks unfinished.",
    badPhone: "Write the phone number in digits.",
    noCharge: "Nothing is ordered until you press the button.",
    back: "Back",
    place: "Place order",
    placing: "Placing your order",
    orderFailed: "The order did not go through.",
    unknown: "We did not hear back, so the order may or may not exist. Check again. You will not get two orders.",
    check: "Check again",
    doneTitle: "Your tickets",
    order: "Order {ref}",
    show: "Show a code at the door.",
    code: "Door code",
    qr: "Picture for code {code}",
    calendar: "Add to calendar",
    again: "Order more",
  },
  ar: {
    where: "المكان",
    when: "الموعد",
    yourTime: "بتوقيتك: {when}",
    tickets: "التذاكر",
    free: "مجانًا",
    opens: "يبدأ البيع في {when}",
    closes: "ينتهي البيع في {when}",
    closed: "انتهى البيع",
    soldOut: "نفدت",
    checking: "جارٍ التحقق من مواعيد البيع",
    allGone: "حُجزت كل التذاكر.",
    left: "المتبقي: {n}",
    limit: "الحد في الطلب الواحد: {n}",
    fewer: "أنقص واحدة",
    more: "أضف واحدة",
    total: "المجموع",
    none: "اختر تذكرة واحدة على الأقل.",
    continue: "متابعة",
    holding: "جارٍ حجز تذاكرك مؤقتًا",
    holdFailed: "تعذّر حجز التذاكر، واختيارك ما زال محفوظًا.",
    gone: "نفد بعض ما اخترته للتو. راجع اختيارك.",
    details: "بياناتك",
    heldFor: "محجوزة لك لمدة {time}",
    expired: "انتهت مدة الحجز المؤقت، وما كتبته ما زال هنا.",
    holdAgain: "احجزها من جديد",
    name: "اسمك",
    email: "البريد الإلكتروني",
    phone: "الهاتف",
    optional: "اختياري",
    ticketName: "الاسم على تذكرة {type} رقم {n}",
    needName: "اكتب اسمك.",
    needEmail: "اكتب بريدك لتصلك التذاكر.",
    badEmail: "يبدو أن عنوان البريد ناقص.",
    badPhone: "اكتب رقم الهاتف بالأرقام.",
    noCharge: "لا يُسجَّل أي طلب قبل أن تضغط الزر.",
    back: "رجوع",
    place: "أرسل الطلب",
    placing: "جارٍ إرسال طلبك",
    orderFailed: "لم يتم الطلب.",
    unknown: "لم يصلنا رد، فقد يكون الطلب سُجّل وقد لا يكون. تحقق مرة أخرى، ولن يتكرر طلبك.",
    check: "تحقق مرة أخرى",
    doneTitle: "تذاكرك",
    order: "الطلب {ref}",
    show: "أظهر الرمز عند الدخول.",
    code: "رمز الدخول",
    qr: "صورة الرمز {code}",
    calendar: "أضف إلى التقويم",
    again: "اطلب المزيد",
  },
}
