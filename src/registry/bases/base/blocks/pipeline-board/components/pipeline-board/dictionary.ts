export type PipelineBoardLang = "en" | "ar"

/** `{name}` is the card and `{stage}` the column. Both are replaced. */
export type PipelineBoardStrings = {
  board: string
  stages: string
  search: string
  noMatch: string
  emptyStage: string
  open: string
  move: string
  moveTo: string
  saving: string
  moved: string
  refused: string
  dismiss: string
  reasonTitle: string
  reason: string
  optional: string
  needReason: string
  cancel: string
  confirm: string
  close: string
  stage: string
}

export const PIPELINE_BOARD_DICTIONARY: Record<PipelineBoardLang, PipelineBoardStrings> = {
  en: {
    board: "Board",
    stages: "Stages",
    search: "Search cards",
    noMatch: "No card matches.",
    emptyStage: "No cards here.",
    open: "Open {name}",
    move: "Move {name}",
    moveTo: "Move to",
    saving: "Saving…",
    moved: "{name} moved to {stage}.",
    refused: "{name} could not move to {stage}.",
    dismiss: "Dismiss",
    reasonTitle: "Move {name} to {stage}",
    reason: "Reason",
    optional: "optional",
    needReason: "Write a reason first.",
    cancel: "Cancel",
    confirm: "Move",
    close: "Close",
    stage: "Stage: {stage}",
  },
  ar: {
    board: "اللوحة",
    stages: "المراحل",
    search: "ابحث في البطاقات",
    noMatch: "لا توجد بطاقة مطابقة.",
    emptyStage: "لا توجد بطاقات هنا.",
    open: "افتح {name}",
    move: "انقل {name}",
    moveTo: "انقل إلى",
    saving: "جارٍ الحفظ…",
    moved: "انتقلت {name} إلى {stage}.",
    refused: "تعذّر نقل {name} إلى {stage}.",
    dismiss: "إخفاء",
    reasonTitle: "نقل {name} إلى {stage}",
    reason: "السبب",
    optional: "اختياري",
    needReason: "اكتب السبب أولًا.",
    cancel: "إلغاء",
    confirm: "انقل",
    close: "إغلاق",
    stage: "المرحلة: {stage}",
  },
}
