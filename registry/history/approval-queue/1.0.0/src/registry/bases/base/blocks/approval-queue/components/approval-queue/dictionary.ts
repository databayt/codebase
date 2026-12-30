export type ApprovalLang = "en" | "ar"

export type ApprovalStrings = {
  title: string
  status: string
  any: string
  pending: string
  approved: string
  rejected: string
  returned: string
  kind: string
  anyKind: string
  search: string
  none: string
  choose: string
  missing: string
  back: string
  select: string
  by: string
  sent: string
  details: string
  files: string
  blocked: string
  history: string
  next: string
  reason: string
  reasonNeeded: string
  approve: string
  reject: string
  return: string
  working: string
  own: string
  notYours: string
  decided: string
  beaten: string
  lost: string
  refused: string
  done: string
  selected: string
  clear: string
  results: string
  waiting: string
  failed: string
  skipped: string
  retry: string
  close: string
}

export const APPROVAL_DICTIONARY: Record<ApprovalLang, ApprovalStrings> = {
  en: {
    title: "Approvals",
    status: "Status",
    any: "All",
    pending: "Waiting",
    approved: "Approved",
    rejected: "Rejected",
    returned: "Sent back",
    kind: "Type",
    anyKind: "All types",
    search: "Search requests",
    none: "No requests match.",
    choose: "Choose a request to read it.",
    missing: "This request is no longer in your list.",
    back: "Back to the list",
    select: "Select {title}",
    by: "Asked by {name}",
    sent: "Sent {when}",
    details: "Details",
    files: "Attachments",
    blocked: "link blocked",
    history: "What happened so far",
    next: "Still to decide after you",
    reason: "Reason or note",
    reasonNeeded: "Write a reason for this decision.",
    approve: "Approve",
    reject: "Reject",
    return: "Send back",
    working: "Recording…",
    own: "You asked for this, so somebody else decides.",
    notYours: "This one is not yours to decide.",
    decided: "{outcome} by {name}, {when}",
    beaten: "Somebody else got there first. This is what they recorded.",
    lost: "No answer came back, so we do not know if it was recorded. Try again; it will not count twice.",
    refused: "The decision was not recorded.",
    done: "{outcome}: {title}",
    selected: "{n} selected",
    clear: "Clear selection",
    results: "Batch results",
    waiting: "Waiting",
    failed: "Not recorded",
    skipped: "Already decided",
    retry: "Retry the ones that failed",
    close: "Close results",
  },
  ar: {
    title: "الموافقات",
    status: "الحالة",
    any: "الكل",
    pending: "بانتظار القرار",
    approved: "مقبول",
    rejected: "مرفوض",
    returned: "أُعيد للتعديل",
    kind: "النوع",
    anyKind: "كل الأنواع",
    search: "ابحث في الطلبات",
    none: "لا توجد طلبات مطابقة.",
    choose: "اختر طلبًا لقراءته.",
    missing: "لم يعد هذا الطلب ضمن قائمتك.",
    back: "العودة إلى القائمة",
    select: "حدِّد {title}",
    by: "مقدِّم الطلب: {name}",
    sent: "أُرسل {when}",
    details: "التفاصيل",
    files: "المرفقات",
    blocked: "الرابط محجوب",
    history: "ما جرى حتى الآن",
    next: "من سيقرر بعدك",
    reason: "السبب أو ملاحظة",
    reasonNeeded: "اكتب سبب هذا القرار.",
    approve: "وافق",
    reject: "ارفض",
    return: "أعِده للتعديل",
    working: "جارٍ التسجيل…",
    own: "هذا طلبك أنت، فيقرر فيه غيرك.",
    notYours: "ليس القرار في هذا الطلب إليك.",
    decided: "{outcome}. القرار من {name}، {when}",
    beaten: "سبقك غيرك إلى القرار، وهذا ما سجّله.",
    lost: "لم يصلنا رد، فلا نعلم هل سُجّل القرار. أعد المحاولة، ولن يُحتسب مرتين.",
    refused: "لم يُسجَّل القرار.",
    done: "{outcome}: {title}",
    selected: "المحدد: {n}",
    clear: "ألغِ التحديد",
    results: "نتائج القرار الجماعي",
    waiting: "في الانتظار",
    failed: "لم يُسجَّل",
    skipped: "سبق البتّ فيه",
    retry: "أعد ما تعذّر",
    close: "أغلق النتائج",
  },
}
