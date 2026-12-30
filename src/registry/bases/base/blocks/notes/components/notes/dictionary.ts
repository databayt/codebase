export type NotesLang = "en" | "ar"

export type NotesStrings = {
  notes: string
  newNote: string
  search: string
  clearSearch: string
  pinned: string
  others: string
  untitled: string
  empty: string
  noMatches: string
  loading: string
  listFailed: string
  noteFailed: string
  retry: string
  pick: string
  back: string
  editor: string
  placeholder: string
  readOnly: string
  unsaved: string
  saving: string
  saved: string
  saveFailed: string
  conflictTitle: string
  conflictText: string
  theirs: string
  keepMine: string
  takeTheirs: string
  pin: string
  unpin: string
  remove: string
  removeAsk: string
  removeYes: string
  keep: string
  /** {title} is replaced. */
  removed: string
  undo: string
  dismiss: string
  createFailed: string
  removeFailed: string
  restoreFailed: string
  pinFailed: string
}

export const NOTES_DICTIONARY: Record<NotesLang, NotesStrings> = {
  en: {
    notes: "Notes",
    newNote: "New note",
    search: "Search notes",
    clearSearch: "Clear search",
    pinned: "Pinned",
    others: "All notes",
    untitled: "Untitled",
    empty: "No notes yet.",
    noMatches: "No notes match your search.",
    loading: "Loading…",
    listFailed: "Notes couldn't be loaded.",
    noteFailed: "This note couldn't be opened.",
    retry: "Try again",
    pick: "Choose a note, or start a new one.",
    back: "Back",
    editor: "Note text",
    placeholder: "Start writing…",
    readOnly: "You can read this note but not change it.",
    unsaved: "Not saved yet",
    saving: "Saving…",
    saved: "Saved",
    saveFailed: "Your changes aren't saved. They are still here.",
    conflictTitle: "This note was changed somewhere else",
    conflictText: "Your text is still in the editor. Choose which version to keep.",
    theirs: "The other version",
    keepMine: "Keep mine",
    takeTheirs: "Use the other one",
    pin: "Pin",
    unpin: "Unpin",
    remove: "Delete",
    removeAsk: "Delete this note?",
    removeYes: "Delete note",
    keep: "Keep it",
    removed: "Deleted “{title}”",
    undo: "Undo",
    dismiss: "Dismiss",
    createFailed: "A new note couldn't be created.",
    removeFailed: "The note wasn't deleted.",
    restoreFailed: "The note couldn't be restored.",
    pinFailed: "The pin wasn't changed.",
  },
  ar: {
    notes: "الملاحظات",
    newNote: "ملاحظة جديدة",
    search: "ابحث في الملاحظات",
    clearSearch: "مسح البحث",
    pinned: "المثبتة",
    others: "كل الملاحظات",
    untitled: "بلا عنوان",
    empty: "لا ملاحظات بعد.",
    noMatches: "لا ملاحظات تطابق بحثك.",
    loading: "جارٍ التحميل…",
    listFailed: "تعذّر تحميل الملاحظات.",
    noteFailed: "تعذّر فتح هذه الملاحظة.",
    retry: "حاول مرة أخرى",
    pick: "اختر ملاحظة أو ابدأ واحدة جديدة.",
    back: "رجوع",
    editor: "نص الملاحظة",
    placeholder: "ابدأ الكتابة…",
    readOnly: "يمكنك قراءة هذه الملاحظة دون تعديلها.",
    unsaved: "لم يُحفظ بعد",
    saving: "جارٍ الحفظ…",
    saved: "تم الحفظ",
    saveFailed: "لم تُحفظ تغييراتك، وما زالت هنا.",
    conflictTitle: "عُدّلت هذه الملاحظة في مكان آخر",
    conflictText: "نصّك ما زال في المحرر. اختر النسخة التي تريد إبقاءها.",
    theirs: "النسخة الأخرى",
    keepMine: "إبقاء نصّي",
    takeTheirs: "اعتماد الأخرى",
    pin: "تثبيت",
    unpin: "إلغاء التثبيت",
    remove: "حذف",
    removeAsk: "هل تريد حذف هذه الملاحظة؟",
    removeYes: "احذف الملاحظة",
    keep: "إبقاء",
    removed: "حُذفت «{title}»",
    undo: "تراجع",
    dismiss: "إخفاء",
    createFailed: "تعذّر إنشاء ملاحظة جديدة.",
    removeFailed: "لم تُحذف الملاحظة.",
    restoreFailed: "تعذّرت استعادة الملاحظة.",
    pinFailed: "لم يتغيّر التثبيت.",
  },
}
