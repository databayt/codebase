export type FormWizardLang = "en" | "ar"

export type FormWizardStrings = {
  steps: string
  /** {n} and {total} are replaced. */
  position: string
  back: string
  next: string
  skip: string
  finish: string
  finishing: string
  saving: string
  saved: string
  optional: string
  saveFailed: string
  submitFailed: string
  doneTitle: string
  doneText: string
}

export const FORM_WIZARD_DICTIONARY: Record<FormWizardLang, FormWizardStrings> = {
  en: {
    steps: "Steps",
    position: "Step {n} of {total}",
    back: "Back",
    next: "Next",
    skip: "Skip",
    finish: "Finish",
    finishing: "Finishing…",
    saving: "Saving…",
    saved: "All changes saved",
    optional: "Optional",
    saveFailed: "This step wasn't saved. Check it and try again.",
    submitFailed: "We couldn't finish. Nothing you entered is lost, so please try again.",
    doneTitle: "All done",
    doneText: "Everything has been saved.",
  },
  ar: {
    steps: "الخطوات",
    position: "الخطوة {n} من {total}",
    back: "السابق",
    next: "التالي",
    skip: "تخطٍّ",
    finish: "إنهاء",
    finishing: "جارٍ الإنهاء…",
    saving: "جارٍ الحفظ…",
    saved: "تم حفظ كل التغييرات",
    optional: "اختياري",
    saveFailed: "لم تُحفظ هذه الخطوة. راجعها ثم حاول مرة أخرى.",
    submitFailed: "تعذّر الإنهاء. كل ما أدخلته محفوظ هنا، حاول مرة أخرى.",
    doneTitle: "اكتمل كل شيء",
    doneText: "تم حفظ جميع البيانات.",
  },
}
