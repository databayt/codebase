export type DataImportLang = "en" | "ar"

export type DataImportStrings = {
  steps: string
  stepFile: string
  stepMatch: string
  stepPreview: string
  stepImport: string
  choose: string
  fileHint: string
  paste: string
  pastePlaceholder: string
  read: string
  errorExcel: string
  errorBinary: string
  errorSize: string
  errorEmpty: string
  errorRead: string
  /** {n} is replaced. */
  errorQuote: string
  errorRows: string
  /** {n} is replaced. */
  found: string
  matchHint: string
  notInFile: string
  column: string
  required: string
  /** {fields} is replaced. */
  missing: string
  /** {field} is replaced. */
  requiredValue: string
  back: string
  next: string
  /** {n} is replaced. */
  ready: string
  bad: string
  onlyBad: string
  row: string
  problems: string
  table: string
  /** {shown} and {total} are replaced. */
  shown: string
  /** {n} is replaced. */
  import: string
  nothing: string
  /** {done} and {total} are replaced. */
  progress: string
  stop: string
  stopping: string
  stopped: string
  batchFailed: string
  unsure: string
  resume: string
  /** {n} is replaced. */
  left: string
  done: string
  imported: string
  failed: string
  skipped: string
  /** {n} is replaced. */
  download: string
  again: string
  againWarning: string
  errorColumn: string
  notSent: string
  rejected: string
  fileName: string
}

export const DATA_IMPORT_DICTIONARY: Record<DataImportLang, DataImportStrings> = {
  en: {
    steps: "Steps",
    stepFile: "File",
    stepMatch: "Columns",
    stepPreview: "Check",
    stepImport: "Import",
    choose: "Choose a CSV file",
    fileHint: "Or drop it here. The first row must hold the column names.",
    paste: "Or paste the rows",
    pastePlaceholder: "Name,Email",
    read: "Read pasted rows",
    errorExcel: "This is an Excel file. In your spreadsheet, save it as CSV and choose that.",
    errorBinary: "This file isn't text. Choose a CSV file.",
    errorSize: "The file is too large. Split it into smaller files.",
    errorEmpty: "No rows found. You need a row of column names and at least one row under it.",
    errorRead: "The file couldn't be read. Choose it again.",
    errorQuote: "A quote opened on row {n} is never closed.",
    errorRows: "Too many rows. The limit is {n}.",
    found: "Rows found: {n}",
    matchHint: "Say which column holds each field.",
    notInFile: "Not in the file",
    column: "Column {n}",
    required: "Required",
    missing: "Choose a column for: {fields}",
    requiredValue: "{field} is missing.",
    back: "Back",
    next: "Continue",
    ready: "Ready to import: {n}",
    bad: "With errors, will be skipped: {n}",
    onlyBad: "Show only rows with errors",
    row: "Row",
    problems: "Problems",
    table: "Preview of the rows",
    shown: "Showing {shown} of {total} rows.",
    import: "Import rows: {n}",
    nothing: "No row can be imported. Fix the file or change the columns.",
    progress: "Sent {done} of {total} rows",
    stop: "Stop",
    stopping: "Stopping after this batch…",
    stopped: "Import stopped",
    batchFailed: "The server couldn't save the next batch. Nothing from it was imported.",
    unsure: "No answer came back, so the last batch may or may not have been saved. Continue sends it again under the same row numbers.",
    resume: "Continue",
    left: "Rows not sent yet: {n}",
    done: "Import finished",
    imported: "Imported",
    failed: "Failed",
    skipped: "Skipped",
    download: "Download rows not imported ({n})",
    again: "Start over",
    againWarning: "Rows already imported stay. Importing the same file again would add them twice.",
    errorColumn: "Error",
    notSent: "Not imported yet",
    rejected: "Rejected by the server",
    fileName: "rows-not-imported.csv",
  },
  ar: {
    steps: "الخطوات",
    stepFile: "الملف",
    stepMatch: "الأعمدة",
    stepPreview: "المراجعة",
    stepImport: "الاستيراد",
    choose: "اختر ملف CSV",
    fileHint: "أو أفلته هنا. يجب أن يحتوي الصف الأول على أسماء الأعمدة.",
    paste: "أو الصق الصفوف",
    pastePlaceholder: "الاسم,البريد",
    read: "قراءة الصفوف الملصقة",
    errorExcel: "هذا ملف Excel. احفظه من برنامج الجداول بصيغة CSV ثم اختره.",
    errorBinary: "هذا الملف ليس نصًا. اختر ملف CSV.",
    errorSize: "الملف كبير جدًا. قسّمه إلى ملفات أصغر.",
    errorEmpty: "لا توجد صفوف. يلزم صف لأسماء الأعمدة وصف واحد على الأقل تحته.",
    errorRead: "تعذّرت قراءة الملف. اختره مرة أخرى.",
    errorQuote: "علامة اقتباس فُتحت في الصف {n} ولم تُغلق.",
    errorRows: "الصفوف أكثر من المسموح. الحد {n}.",
    found: "عدد الصفوف: {n}",
    matchHint: "حدّد العمود الخاص بكل حقل.",
    notInFile: "غير موجود في الملف",
    column: "العمود {n}",
    required: "مطلوب",
    missing: "اختر عمودًا لكل من: {fields}",
    requiredValue: "حقل «{field}» فارغ.",
    back: "السابق",
    next: "متابعة",
    ready: "جاهزة للاستيراد: {n}",
    bad: "بها أخطاء وستُتخطى: {n}",
    onlyBad: "عرض الصفوف التي بها أخطاء فقط",
    row: "الصف",
    problems: "الأخطاء",
    table: "معاينة الصفوف",
    shown: "المعروض {shown} من {total} صفًا.",
    import: "استيراد الصفوف: {n}",
    nothing: "لا يمكن استيراد أي صف. صحّح الملف أو غيّر الأعمدة.",
    progress: "أُرسل {done} من {total} صفًا",
    stop: "إيقاف",
    stopping: "سيتوقف بعد هذه الدفعة…",
    stopped: "توقف الاستيراد",
    batchFailed: "تعذّر على الخادم حفظ الدفعة التالية، ولم يُستورد منها شيء.",
    unsure: "لم يصل رد، فربما حُفظت الدفعة الأخيرة وربما لا. ستُرسل مرة أخرى بأرقام الصفوف نفسها عند المتابعة.",
    resume: "متابعة الاستيراد",
    left: "صفوف لم تُرسل بعد: {n}",
    done: "اكتمل الاستيراد",
    imported: "استُوردت",
    failed: "تعذّرت",
    skipped: "تُخطيت",
    download: "تنزيل الصفوف غير المستوردة ({n})",
    again: "البدء من جديد",
    againWarning: "الصفوف المستوردة تبقى كما هي، وإعادة استيراد الملف نفسه تضيفها مرتين.",
    errorColumn: "الخطأ",
    notSent: "لم يُستورد بعد",
    rejected: "رفضه الخادم",
    fileName: "rows-not-imported.csv",
  },
}
