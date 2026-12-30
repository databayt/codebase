import type { MarkProblem } from "./marks"

export type GradebookLang = "en" | "ar"

const en = {
  caption: "Marks of each person in each assessment",
  person: "Person",
  average: "Average",
  groupAverage: "Group average",
  outOf: "out of {max}",
  weight: "weight {weight}",
  absent: "Absent",
  excused: "Excused",
  assessment: "Assessment",
  hint: "Type a mark, a for absent or e for excused. Enter goes down and Escape undoes.",
  rule: "Averages count absent as zero and leave out excused and unmarked.",
  saving: "Saving…",
  saved: "All marks saved",
  notSaved: "not saved",
  refused: "The mark was not accepted and went back.",
  dismiss: "Dismiss",
  checkPaste: "Check before pasting",
  changes: "Marks to change: {n}",
  bad: "Refused: {n}",
  outside: "Outside the table: {n}",
  more: "and {n} more",
  apply: "Apply",
  cancel: "Cancel",
  tooBig: "That is too much to paste at once. Copy fewer cells.",
  empty: "There is nobody or nothing to mark yet.",
}

export type GradebookStrings = typeof en

const ar: GradebookStrings = {
  caption: "درجات كل شخص في كل تقييم",
  person: "الاسم",
  average: "المعدل",
  groupAverage: "معدل المجموعة",
  outOf: "من {max}",
  weight: "الوزن {weight}",
  absent: "غائب",
  excused: "معفى",
  assessment: "التقييم",
  hint: "اكتب الدرجة، أو غ للغائب، أو ع للمعفى. مفتاح Enter ينزل، وEscape يتراجع.",
  rule: "المعدل يحسب الغائب صفرًا ولا يدخل المعفى ولا ما لم يُرصد.",
  saving: "جارٍ الحفظ…",
  saved: "حُفظت كل الدرجات",
  notSaved: "لم تُحفظ",
  refused: "لم تُقبل الدرجة وعادت كما كانت.",
  dismiss: "إخفاء",
  checkPaste: "راجع قبل اللصق",
  changes: "درجات ستتغير: {n}",
  bad: "مرفوضة: {n}",
  outside: "خارج الجدول: {n}",
  more: "و{n} غيرها",
  apply: "طبّق",
  cancel: "إلغاء",
  tooBig: "المنسوخ أكبر مما يُلصق دفعة واحدة. انسخ خلايا أقل.",
  empty: "لا يوجد من يُرصد له أو ما يُرصد بعد.",
}

export const GRADEBOOK_DICTIONARY: Record<GradebookLang, GradebookStrings> = { en, ar }

export const PROBLEMS: Record<GradebookLang, Record<MarkProblem, string>> = {
  en: { notNumber: "Not a mark.", decimals: "Two decimals at most.", tooHigh: "Above the most for this assessment." },
  ar: { notNumber: "ليست درجة.", decimals: "خانتان عشريتان على الأكثر.", tooHigh: "أعلى من الدرجة الكاملة لهذا التقييم." },
}

export const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, () => String(value)), text)
