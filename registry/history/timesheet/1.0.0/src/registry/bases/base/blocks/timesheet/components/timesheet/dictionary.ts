const en = {
  title: "My week", task: "Project and task", total: "Total", dayTotal: "Day total", weekTotal: "Week total",
  status: { draft: "Draft", submitted: "Waiting for approval", returned: "Returned to you", approved: "Approved" },
  returnedBecause: "Reason given", lockedSubmitted: "Sent for approval. It cannot be changed while it waits.",
  lockedApproved: "Approved and locked.", hoursFor: "Hours", noteFor: "Note", addNote: "Add a note",
  format: "Type 7.5 or 7:30.", invalid: "This cannot be read. Type 7.5 or 7:30, up to 24 hours.",
  overMax: "Over the daily limit of", noRows: "No rows yet. Add one below.",
  addLabel: "Add a row", choose: "Choose a task", add: "Add row", allAdded: "Every task is already on the sheet.",
  pickFirst: "Choose a task first.", copy: "Copy last week's rows",
  copyNothing: "There is nothing new to copy from last week.", unknownTask: "Unknown task",
  save: "Save draft", saving: "Saving", saved: "Draft saved.", unsavedNote: "You have changes that are not saved.",
  nothingToSave: "Nothing has changed.",
  submit: "Submit for approval", submitting: "Submitting", submitted: "Submitted.",
  saveFirst: "Save your changes before submitting.", nothingToSubmit: "Log some hours before submitting.",
  confirmSubmit: "Press again to submit", failed: "That did not go through. Your typing is still here.",
  failedWeek: "Not saved yet: week starting",
  changed: "This week was changed elsewhere. What you typed is still here; check it, then try again.",
  lockedTyping: "This week was locked before your last changes were saved. They are not part of it.",
  theirs: "Saved now",
  timer: "Timer", start: "Start", stop: "Stop and record", starting: "Starting", stopping: "Stopping",
  running: "Running", elapsed: "Elapsed", timerStarted: "Timer started.", timerStopped: "Time recorded.",
  timerFailed: "The timer did not respond. Try again.",
}

export type TimesheetStrings = typeof en
export type TimesheetLang = "en" | "ar"

const ar: TimesheetStrings = {
  title: "أسبوعي", task: "المشروع والمهمة", total: "المجموع", dayTotal: "مجموع اليوم", weekTotal: "مجموع الأسبوع",
  status: { draft: "مسودة", submitted: "بانتظار الاعتماد", returned: "أُعيد إليك", approved: "معتمد" },
  returnedBecause: "سبب الإعادة", lockedSubmitted: "أُرسل للاعتماد، ولا يمكن تعديله أثناء الانتظار.",
  lockedApproved: "اعتُمد وأُقفل.", hoursFor: "ساعات", noteFor: "ملاحظة", addNote: "أضف ملاحظة",
  format: "اكتب ٧٫٥ أو ٧:٣٠.", invalid: "تعذّرت قراءة المدة. اكتب ٧٫٥ أو ٧:٣٠، وبحد أقصى ٢٤ ساعة.",
  overMax: "تجاوزت الحد اليومي وهو", noRows: "لا توجد صفوف بعد. أضف صفًا من الأسفل.",
  addLabel: "إضافة صف", choose: "اختر مهمة", add: "أضف الصف", allAdded: "كل المهام موجودة في الجدول.",
  pickFirst: "اختر مهمة أولًا.", copy: "انسخ صفوف الأسبوع الماضي",
  copyNothing: "لا يوجد جديد لنسخه من الأسبوع الماضي.", unknownTask: "مهمة غير معروفة",
  save: "احفظ المسودة", saving: "جارٍ الحفظ", saved: "حُفظت المسودة.", unsavedNote: "لديك تغييرات لم تُحفظ.",
  nothingToSave: "لم يتغير شيء.", submit: "أرسل للاعتماد", submitting: "جارٍ الإرسال", submitted: "أُرسل.",
  saveFirst: "احفظ تغييراتك قبل الإرسال.", nothingToSubmit: "سجّل بعض الساعات قبل الإرسال.",
  confirmSubmit: "اضغط مرة أخرى للإرسال", failed: "لم تتم العملية. ما كتبته ما زال هنا.",
  failedWeek: "لم يُحفظ بعد: أسبوع يبدأ",
  changed: "تغيّر هذا الأسبوع من مكان آخر. ما كتبته ما زال هنا، فراجعه ثم أعد المحاولة.", lockedTyping: "أُقفل هذا الأسبوع قبل حفظ آخر تغييراتك، فلم تُحتسب فيه.",
  theirs: "المحفوظ الآن",
  timer: "المؤقّت", start: "ابدأ", stop: "أوقف وسجّل", starting: "جارٍ البدء", stopping: "جارٍ الإيقاف",
  running: "يعمل الآن", elapsed: "الوقت المنقضي", timerStarted: "بدأ المؤقّت.", timerStopped: "سُجّل الوقت.",
  timerFailed: "لم يستجب المؤقّت. حاول مرة أخرى.",
}

export const TIMESHEET_DICTIONARY: Record<TimesheetLang, TimesheetStrings> = { en, ar }
