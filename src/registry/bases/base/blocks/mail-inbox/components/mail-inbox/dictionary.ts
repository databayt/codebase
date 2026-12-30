export type MailInboxLang = "en" | "ar"

export type MailInboxStrings = {
  mail: string
  folders: string
  messages: string
  compose: string
  search: string
  clearSearch: string
  refresh: string
  back: string
  unread: string
  /** {n} is replaced. */
  unreadCount: string
  noSubject: string
  empty: string
  noMatches: string
  loading: string
  loadMore: string
  foldersFailed: string
  listFailed: string
  messageFailed: string
  retry: string
  pick: string
  reply: string
  replyAll: string
  forward: string
  from: string
  to: string
  cc: string
  subject: string
  body: string
  /** {date} and {name} are replaced. */
  wrote: string
  forwarded: string
  date: string
  newMessage: string
  send: string
  sending: string
  cancel: string
  discardAsk: string
  discard: string
  keep: string
  needRecipient: string
  /** {value} is replaced. */
  badRecipient: string
  sendFailed: string
  sent: string
}

export const MAIL_INBOX_DICTIONARY: Record<MailInboxLang, MailInboxStrings> = {
  en: {
    mail: "Mail",
    folders: "Folders",
    messages: "Messages",
    compose: "Compose",
    search: "Search mail",
    clearSearch: "Clear search",
    refresh: "Refresh",
    back: "Back",
    unread: "Unread",
    unreadCount: "{n} unread",
    noSubject: "(no subject)",
    empty: "Nothing here yet.",
    noMatches: "No messages match your search.",
    loading: "Loading…",
    loadMore: "Load more",
    foldersFailed: "Folders couldn't be loaded.",
    listFailed: "Messages couldn't be loaded.",
    messageFailed: "This message couldn't be opened.",
    retry: "Try again",
    pick: "Choose a message to read it.",
    reply: "Reply",
    replyAll: "Reply all",
    forward: "Forward",
    from: "From",
    to: "To",
    cc: "Cc",
    subject: "Subject",
    body: "Message",
    wrote: "On {date}, {name} wrote:",
    forwarded: "---------- Forwarded message ----------",
    date: "Date",
    newMessage: "New message",
    send: "Send",
    sending: "Sending…",
    cancel: "Cancel",
    discardAsk: "Throw away this draft?",
    discard: "Discard draft",
    keep: "Keep writing",
    needRecipient: "Add at least one recipient.",
    badRecipient: "This isn't an email address: {value}",
    sendFailed: "The message wasn't sent. Your draft is still here.",
    sent: "Message sent",
  },
  ar: {
    mail: "البريد",
    folders: "المجلدات",
    messages: "الرسائل",
    compose: "إنشاء",
    search: "ابحث في البريد",
    clearSearch: "مسح البحث",
    refresh: "تحديث",
    back: "رجوع",
    unread: "غير مقروءة",
    unreadCount: "غير المقروءة: {n}",
    noSubject: "(بلا موضوع)",
    empty: "لا رسائل هنا بعد.",
    noMatches: "لا رسائل تطابق بحثك.",
    loading: "جارٍ التحميل…",
    loadMore: "عرض المزيد",
    foldersFailed: "تعذّر تحميل المجلدات.",
    listFailed: "تعذّر تحميل الرسائل.",
    messageFailed: "تعذّر فتح هذه الرسالة.",
    retry: "حاول مرة أخرى",
    pick: "اختر رسالة لقراءتها.",
    reply: "رد",
    replyAll: "رد على الجميع",
    forward: "إعادة توجيه",
    from: "من",
    to: "إلى",
    cc: "نسخة",
    subject: "الموضوع",
    body: "نص الرسالة",
    wrote: "في {date} كتب {name}:",
    forwarded: "---------- رسالة معاد توجيهها ----------",
    date: "التاريخ",
    newMessage: "رسالة جديدة",
    send: "إرسال",
    sending: "جارٍ الإرسال…",
    cancel: "إلغاء",
    discardAsk: "هل تتخلى عن هذه المسودة؟",
    discard: "تجاهل المسودة",
    keep: "متابعة الكتابة",
    needRecipient: "أضف مستلمًا واحدًا على الأقل.",
    badRecipient: "هذا ليس عنوان بريد: {value}",
    sendFailed: "لم تُرسل الرسالة. مسودتك ما زالت هنا.",
    sent: "أُرسلت الرسالة",
  },
}
