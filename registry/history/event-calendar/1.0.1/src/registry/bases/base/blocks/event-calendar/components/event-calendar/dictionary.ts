export type EventCalendarLang = "en" | "ar"

export type EventCalendarStrings = {
  calendar: string
  month: string
  week: string
  agenda: string
  views: string
  previous: string
  next: string
  today: string
  newEvent: string
  editEvent: string
  viewEvent: string
  allDay: string
  /** {n} is replaced. */
  more: string
  /** {n} is replaced. */
  count: string
  untitled: string
  title: string
  starts: string
  ends: string
  startTime: string
  endTime: string
  notes: string
  save: string
  saving: string
  cancel: string
  close: string
  remove: string
  removeAsk: string
  removeYes: string
  removing: string
  keep: string
  discardAsk: string
  discard: string
  needTitle: string
  needDate: string
  badOrder: string
  loading: string
  loadFailed: string
  retry: string
  saveFailed: string
  removeFailed: string
  saved: string
  removed: string
  empty: string
  /** {zone} is replaced. */
  zone: string
}

export const EVENT_CALENDAR_DICTIONARY: Record<EventCalendarLang, EventCalendarStrings> = {
  en: {
    calendar: "Calendar",
    month: "Month",
    week: "Week",
    agenda: "Agenda",
    views: "View",
    previous: "Previous",
    next: "Next",
    today: "Today",
    newEvent: "New event",
    editEvent: "Edit event",
    viewEvent: "Event",
    allDay: "All day",
    more: "{n} more",
    count: "Events: {n}",
    untitled: "Untitled",
    title: "Title",
    starts: "Starts",
    ends: "Ends",
    startTime: "Start time",
    endTime: "End time",
    notes: "Notes",
    save: "Save",
    saving: "Saving…",
    cancel: "Cancel",
    close: "Close",
    remove: "Delete",
    removeAsk: "Delete this event? This can't be undone.",
    removeYes: "Delete event",
    removing: "Deleting…",
    keep: "Keep it",
    discardAsk: "Discard your changes?",
    discard: "Discard",
    needTitle: "Enter a title.",
    needDate: "Enter a valid date and time.",
    badOrder: "The end must come after the start.",
    loading: "Loading events…",
    loadFailed: "Events couldn't be loaded.",
    retry: "Try again",
    saveFailed: "The event wasn't saved. Please try again.",
    removeFailed: "The event wasn't deleted. Please try again.",
    saved: "Event saved",
    removed: "Event deleted",
    empty: "No events in this period.",
    zone: "Times are shown in {zone}",
  },
  ar: {
    calendar: "التقويم",
    month: "شهر",
    week: "أسبوع",
    agenda: "القائمة",
    views: "طريقة العرض",
    previous: "السابق",
    next: "التالي",
    today: "اليوم",
    newEvent: "موعد جديد",
    editEvent: "تعديل الموعد",
    viewEvent: "الموعد",
    allDay: "طوال اليوم",
    more: "{n} أخرى",
    count: "المواعيد: {n}",
    untitled: "بلا عنوان",
    title: "العنوان",
    starts: "يبدأ",
    ends: "ينتهي",
    startTime: "وقت البدء",
    endTime: "وقت الانتهاء",
    notes: "ملاحظات",
    save: "حفظ",
    saving: "جارٍ الحفظ…",
    cancel: "إلغاء",
    close: "إغلاق",
    remove: "حذف",
    removeAsk: "هل تريد حذف هذا الموعد؟ لا يمكن التراجع.",
    removeYes: "احذف الموعد",
    removing: "جارٍ الحذف…",
    keep: "إبقاء",
    discardAsk: "هل تتجاهل التغييرات؟",
    discard: "تجاهل",
    needTitle: "اكتب عنوانًا.",
    needDate: "أدخل تاريخًا ووقتًا صحيحين.",
    badOrder: "يجب أن يكون الانتهاء بعد البدء.",
    loading: "جارٍ تحميل المواعيد…",
    loadFailed: "تعذّر تحميل المواعيد.",
    retry: "حاول مرة أخرى",
    saveFailed: "لم يُحفظ الموعد. حاول مرة أخرى.",
    removeFailed: "لم يُحذف الموعد. حاول مرة أخرى.",
    saved: "حُفظ الموعد",
    removed: "حُذف الموعد",
    empty: "لا مواعيد في هذه الفترة.",
    zone: "الأوقات بتوقيت {zone}",
  },
}
