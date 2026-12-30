export type QueueLang = "en" | "ar"

export type QueueStrings = {
  title: string
  order: string
  sound: string
  soundOn: string
  soundOff: string
  soundWaiting: string
  stale: string
  refresh: string
  empty: string
  table: string
  pickup: string
  delivery: string
  waiting: string
  late: string
  minutes: string
  hours: string
  advance: string
  back: string
  cancel: string
  reason: string
  reasonNeeded: string
  confirmCancel: string
  keep: string
  cancelling: string
  moved: string
  saving: string
  undo: string
  movedElsewhere: string
  gone: string
  cancelled: string
  conflict: string
  failed: string
  arrived: string
  ready: string
}

export const QUEUE_DICTIONARY: Record<QueueLang, QueueStrings> = {
  en: {
    title: "Order board",
    order: "Order {n}",
    sound: "New order sound",
    soundOn: "Sound on",
    soundOff: "Sound off",
    soundWaiting: "Press to hear sound",
    stale: "These orders have not been updated for {t}.",
    refresh: "Update now",
    empty: "Nothing here",
    table: "Table",
    pickup: "Pickup",
    delivery: "Delivery",
    waiting: "Waiting {t}",
    late: "Late: {t}",
    minutes: "{m} min",
    hours: "{h} h {m} min",
    advance: "Move to {stage}",
    back: "Back to {stage}",
    cancel: "Cancel order",
    reason: "Why is it being cancelled?",
    reasonNeeded: "Write a reason first.",
    confirmCancel: "Confirm cancelling",
    keep: "Keep it",
    cancelling: "Cancelling…",
    moved: "Moved to {stage}",
    saving: "Saving…",
    undo: "Undo",
    movedElsewhere: "Another screen moved this to {stage}",
    gone: "No longer on the board",
    cancelled: "Cancelled",
    conflict: "Another screen changed this first. Check it, then press again.",
    failed: "That was not saved.",
    arrived: "New order {n}",
    ready: "{item} is done",
  },
  ar: {
    title: "لوحة الطلبات",
    order: "طلب {n}",
    sound: "صوت الطلب الجديد",
    soundOn: "الصوت يعمل",
    soundOff: "الصوت متوقف",
    soundWaiting: "اضغط لتسمع الصوت",
    stale: "لم تُحدَّث هذه الطلبات منذ {t}.",
    refresh: "حدِّث الآن",
    empty: "لا شيء هنا",
    table: "طاولة",
    pickup: "استلام",
    delivery: "توصيل",
    waiting: "ينتظر منذ {t}",
    late: "متأخر: {t}",
    minutes: "{m} د",
    hours: "{h} س {m} د",
    advance: "انقل إلى {stage}",
    back: "أرجِع إلى {stage}",
    cancel: "ألغِ الطلب",
    reason: "ما سبب الإلغاء؟",
    reasonNeeded: "اكتب السبب أولًا.",
    confirmCancel: "أكِّد الإلغاء",
    keep: "أبقِ الطلب",
    cancelling: "جارٍ الإلغاء…",
    moved: "نُقل إلى {stage}",
    saving: "جارٍ الحفظ…",
    undo: "تراجع",
    movedElsewhere: "نقلته شاشة أخرى إلى {stage}",
    gone: "لم يعد على اللوحة",
    cancelled: "أُلغي",
    conflict: "غيّرته شاشة أخرى قبلك. راجعه ثم اضغط مرة أخرى.",
    failed: "لم يُحفظ ذلك.",
    arrived: "طلب جديد {n}",
    ready: "{item} جاهز",
  },
}
