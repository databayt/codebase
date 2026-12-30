export type FileUploadLang = "en" | "ar"

export type FileUploadStrings = {
  drop: string
  dropOne: string
  browse: string
  /** {size} is replaced. */
  maxSize: string
  /** {n} is replaced. */
  maxFiles: string
  list: string
  queued: string
  uploading: string
  done: string
  failed: string
  cancelled: string
  /** {name} is replaced in the three labels. */
  cancel: string
  retry: string
  remove: string
  /** {done}, {total} and {failed} are replaced. */
  summary: string
  summaryFailed: string
  rejected: string
  wrongType: string
  /** {size} is replaced. */
  tooLarge: string
  empty: string
  /** {n} is replaced. */
  tooMany: string
  wait: string
}

export const FILE_UPLOAD_DICTIONARY: Record<FileUploadLang, FileUploadStrings> = {
  en: {
    drop: "Drop files here",
    dropOne: "Drop a file here",
    browse: "or click to choose",
    maxSize: "Up to {size} each",
    maxFiles: "Files allowed: {n}",
    list: "Files",
    queued: "Waiting",
    uploading: "Uploading",
    done: "Uploaded",
    failed: "Upload failed. Please try again.",
    cancelled: "Cancelled",
    cancel: "Cancel {name}",
    retry: "Retry {name}",
    remove: "Remove {name}",
    summary: "Uploaded {done} of {total}.",
    summaryFailed: "Failed: {failed}.",
    rejected: "Not added:",
    wrongType: "This type of file isn't accepted.",
    tooLarge: "Larger than {size}.",
    empty: "The file is empty.",
    tooMany: "You can add up to {n}.",
    wait: "Wait for the uploads to finish, or cancel them.",
  },
  ar: {
    drop: "أفلت الملفات هنا",
    dropOne: "أفلت الملف هنا",
    browse: "أو اضغط للاختيار",
    maxSize: "حتى {size} للملف",
    maxFiles: "عدد الملفات المسموح: {n}",
    list: "الملفات",
    queued: "في الانتظار",
    uploading: "جارٍ الرفع",
    done: "تم الرفع",
    failed: "تعذّر الرفع. حاول مرة أخرى.",
    cancelled: "أُلغي الرفع",
    cancel: "إلغاء رفع {name}",
    retry: "إعادة رفع {name}",
    remove: "إزالة {name}",
    summary: "رُفع {done} من {total}.",
    summaryFailed: "تعذّر رفع: {failed}.",
    rejected: "لم تُضف:",
    wrongType: "هذا النوع من الملفات غير مقبول.",
    tooLarge: "أكبر من {size}.",
    empty: "الملف فارغ.",
    tooMany: "الحد الأقصى للملفات: {n}.",
    wait: "انتظر حتى يكتمل الرفع، أو ألغه.",
  },
}
