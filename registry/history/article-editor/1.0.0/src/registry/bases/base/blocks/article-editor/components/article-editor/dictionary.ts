export type ArticleLang = "en" | "ar"

export type ArticleStrings = {
  title: string
  slug: string
  slugAuto: string
  summary: string
  cover: string
  choose: string
  replace: string
  removeImage: string
  uploading: string
  retryUpload: string
  uploadFailed: string
  notImage: string
  alt: string
  body: string
  heading: string
  paragraph: string
  list: string
  quote: string
  code: string
  image: string
  divider: string
  add: string
  listHint: string
  bold: string
  italic: string
  link: string
  selectFirst: string
  address: string
  addLink: string
  removeLink: string
  cancel: string
  badAddress: string
  up: string
  down: string
  remove: string
  removed: string
  undo: string
  preview: string
  edit: string
  saved: string
  saving: string
  dirty: string
  failed: string
  retry: string
  conflict: string
  theirs: string
  keepMine: string
  takeTheirs: string
  offer: string
  offerOld: string
  restore: string
  discard: string
  draft: string
  scheduled: string
  published: string
  publish: string
  update: string
  unpublish: string
  when: string
  schedule: string
  zone: string
  willAppear: string
  needTitle: string
  needSlug: string
  needTime: string
  past: string
  skipped: string
  untitled: string
}

export const ARTICLE_DICTIONARY: Record<ArticleLang, ArticleStrings> = {
  en: {
    title: "Title",
    slug: "Address",
    slugAuto: "Make it from the title",
    summary: "Summary",
    cover: "Cover image",
    choose: "Choose an image",
    replace: "Replace",
    removeImage: "Remove image",
    uploading: "Uploading…",
    retryUpload: "Try the upload again",
    uploadFailed: "The image was not uploaded.",
    notImage: "Choose an image file.",
    alt: "Describe the image for people who cannot see it",
    body: "Body",
    heading: "Heading",
    paragraph: "Paragraph",
    list: "List",
    quote: "Quote",
    code: "Code",
    image: "Image",
    divider: "Divider",
    add: "Add to the article",
    listHint: "One item on each line",
    bold: "Bold",
    italic: "Italic",
    link: "Link",
    selectFirst: "Select some words first.",
    address: "Web or mail address",
    addLink: "Add the link",
    removeLink: "Remove link",
    cancel: "Cancel",
    badAddress: "Use a web address, a mail address or a path starting with a slash.",
    up: "Move up",
    down: "Move down",
    remove: "Delete",
    removed: "{kind} deleted",
    undo: "Undo",
    preview: "Preview",
    edit: "Keep writing",
    saved: "Saved",
    saving: "Saving…",
    dirty: "Not saved yet",
    failed: "Saving failed. Your words are still here.",
    retry: "Try saving again",
    conflict: "Somebody else saved this article while you were writing. Nothing of theirs has been overwritten.",
    theirs: "Their title: {title}",
    keepMine: "Keep what I wrote",
    takeTheirs: "Take their version",
    offer: "This device holds writing that was never saved.",
    offerOld: "This device holds unsaved writing from before the latest saved version.",
    restore: "Bring it back",
    discard: "Throw it away",
    draft: "Draft",
    scheduled: "Scheduled for {when}",
    published: "Published",
    publish: "Publish now",
    update: "Update the published article",
    unpublish: "Unpublish",
    when: "Publish at",
    schedule: "Schedule",
    zone: "Clock of {zone}",
    willAppear: "It will appear {when}",
    needTitle: "Give the article a title.",
    needSlug: "Give the article an address.",
    needTime: "Pick a date and a time.",
    past: "That time has passed.",
    skipped: "The clocks jump over that time. Pick another.",
    untitled: "Untitled",
  },
  ar: {
    title: "العنوان",
    slug: "رابط المقال",
    slugAuto: "كوِّنه من العنوان",
    summary: "الملخص",
    cover: "صورة الغلاف",
    choose: "اختر صورة",
    replace: "استبدل",
    removeImage: "أزل الصورة",
    uploading: "جارٍ الرفع…",
    retryUpload: "أعد رفع الصورة",
    uploadFailed: "لم تُرفع الصورة.",
    notImage: "اختر ملف صورة.",
    alt: "صف الصورة لمن لا يراها",
    body: "المتن",
    heading: "عنوان فرعي",
    paragraph: "فقرة",
    list: "قائمة",
    quote: "اقتباس",
    code: "شيفرة",
    image: "صورة",
    divider: "فاصل",
    add: "أضف إلى المقال",
    listHint: "كل بند في سطر",
    bold: "عريض",
    italic: "مائل",
    link: "رابط",
    selectFirst: "حدِّد كلمات أولًا.",
    address: "عنوان موقع أو بريد",
    addLink: "أضف الرابط",
    removeLink: "أزل الرابط",
    cancel: "إلغاء",
    badAddress: "استعمل عنوان موقع أو بريد، أو مسارًا يبدأ بشرطة مائلة.",
    up: "انقل إلى أعلى",
    down: "انقل إلى أسفل",
    remove: "احذف",
    removed: "حُذف العنصر: {kind}",
    undo: "تراجع",
    preview: "معاينة",
    edit: "تابع الكتابة",
    saved: "محفوظ",
    saving: "جارٍ الحفظ…",
    dirty: "لم يُحفظ بعد",
    failed: "تعذّر الحفظ، وكلامك ما زال هنا.",
    retry: "أعد الحفظ",
    conflict: "حفظ شخص آخر هذا المقال وأنت تكتب. لم يُكتب فوق شيء من عمله.",
    theirs: "العنوان عنده: {title}",
    keepMine: "أبقِ ما كتبتُه",
    takeTheirs: "خذ نسخته",
    offer: "على هذا الجهاز كتابة لم تُحفظ.",
    offerOld: "على هذا الجهاز كتابة غير محفوظة أقدم من آخر نسخة محفوظة.",
    restore: "استرجعها",
    discard: "تخلّص منها",
    draft: "مسودة",
    scheduled: "مجدول في {when}",
    published: "منشور",
    publish: "انشر الآن",
    update: "حدِّث المقال المنشور",
    unpublish: "ألغِ النشر",
    when: "موعد النشر",
    schedule: "جدوِل",
    zone: "بتوقيت {zone}",
    willAppear: "سيظهر {when}",
    needTitle: "ضع للمقال عنوانًا.",
    needSlug: "ضع للمقال رابطًا.",
    needTime: "اختر التاريخ والساعة.",
    past: "هذا الوقت قد مضى.",
    skipped: "الساعة تقفز فوق هذا الوقت، اختر غيره.",
    untitled: "بلا عنوان",
  },
}
