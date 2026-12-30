export type DataExportLang = "en" | "ar"

export type DataExportStrings = {
  export: string
  csv: string
  print: string
  preparing: string
  /** {n} is replaced. */
  downloaded: string
  printing: string
  count: string
  empty: string
  failed: string
  yes: string
  no: string
}

export const DATA_EXPORT_DICTIONARY: Record<DataExportLang, DataExportStrings> = {
  en: {
    export: "Export",
    csv: "Download CSV",
    print: "Print",
    preparing: "Preparing…",
    downloaded: "Downloaded. Rows: {n}",
    printing: "Sent to print. Rows: {n}",
    count: "Rows: {n}",
    empty: "There is nothing to export.",
    failed: "The export failed. Please try again.",
    yes: "Yes",
    no: "No",
  },
  ar: {
    export: "تصدير",
    csv: "تنزيل CSV",
    print: "طباعة",
    preparing: "جارٍ التجهيز…",
    downloaded: "تم التنزيل. عدد الصفوف: {n}",
    printing: "أُرسل للطباعة. عدد الصفوف: {n}",
    count: "عدد الصفوف: {n}",
    empty: "لا توجد بيانات للتصدير.",
    failed: "تعذّر التصدير. حاول مرة أخرى.",
    yes: "نعم",
    no: "لا",
  },
}
