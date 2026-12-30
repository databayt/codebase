export type CoursePlayerLang = "en" | "ar"

const en = {
  course: "Course",
  outline: "Lessons",
  progress: "{done} of {total} lessons done",
  done: "Done",
  locked: "Locked",
  lockedTitle: "This lesson is not open yet",
  next: "Next lesson",
  previous: "Previous lesson",
  markDone: "Mark as done",
  completed: "Lesson done",
  completing: "Saving…",
  completeFailed: "The lesson could not be marked as done.",
  unsaved: "Your place is not saved yet. The next save will try again.",
  retry: "Try again",
  noVideo: "The video is not ready yet.",
  videoFailed: "The video could not be loaded.",
  download: "Download {name}",
  attachments: "Attached files",
  badLink: "{name}: this link cannot be opened.",
  notes: "My notes",
  newNote: "Write a note",
  addNote: "Add note",
  saving: "Saving…",
  noteAt: "Kept at {time}",
  jumpTo: "Go to {time} in the video",
  deleteNote: "Delete note",
  noteFailed: "The note was not saved. Your words are still here.",
  empty: "This course has no lessons yet.",
}

export type CourseStrings = typeof en

const ar: CourseStrings = {
  course: "الدورة",
  outline: "الدروس",
  progress: "أنجزت {done} من {total}",
  done: "منجز",
  locked: "مقفل",
  lockedTitle: "هذا الدرس لم يُفتح بعد",
  next: "الدرس التالي",
  previous: "الدرس السابق",
  markDone: "علّمه منجزًا",
  completed: "أنجزت هذا الدرس",
  completing: "يجري الحفظ…",
  completeFailed: "تعذّر تسجيل إنجاز الدرس.",
  unsaved: "لم يُحفظ موضعك بعد، وسنعيد المحاولة مع الحفظ التالي.",
  retry: "أعد المحاولة",
  noVideo: "الفيديو غير جاهز بعد.",
  videoFailed: "تعذّر تحميل الفيديو.",
  download: "نزّل {name}",
  attachments: "الملفات المرفقة",
  badLink: "{name}: لا يمكن فتح هذا الرابط.",
  notes: "ملاحظاتي",
  newNote: "اكتب ملاحظة",
  addNote: "أضف الملاحظة",
  saving: "يجري الحفظ…",
  noteAt: "تُحفظ عند {time}",
  jumpTo: "انتقل إلى {time} في الفيديو",
  deleteNote: "احذف الملاحظة",
  noteFailed: "لم تُحفظ الملاحظة، وما كتبته باقٍ هنا.",
  empty: "لا دروس في هذه الدورة بعد.",
}

export const COURSE_PLAYER_DICTIONARY: Record<CoursePlayerLang, CourseStrings> = { en, ar }

export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all)
