export type CashierLang = "en" | "ar"

export type CashierStrings = {
  menu: string
  search: string
  categories: string
  all: string
  noMatch: string
  soldOut: string
  /** {name} is replaced in these three. */
  options: string
  edit: string
  added: string
  ticketFull: string
  chooseExactly: string
  chooseUpTo: string
  chooseAtLeast: string
  required: string
  note: string
  quantity: string
  decrease: string
  increase: string
  remove: string
  close: string
  /** {price} is replaced. */
  add: string
  save: string
  ticket: string
  emptyTicket: string
  clear: string
  goneName: string
  gone: string
  optionsChanged: string
  blocked: string
  service: string
  dineIn: string
  takeaway: string
  customer: string
  ticketNote: string
  total: string
  received: string
  exact: string
  change: string
  short: string
  /** {price} is replaced. */
  charge: string
  charging: string
  failed: string
  done: string
  stillOwed: string
  print: string
  newTicket: string
  receipt: string
  reference: string
  thanks: string
}

export const CASHIER_DICTIONARY: Record<CashierLang, CashierStrings> = {
  en: {
    menu: "Menu",
    search: "Search the menu",
    categories: "Categories",
    all: "All",
    noMatch: "Nothing matches.",
    soldOut: "Sold out",
    options: "Options for {name}",
    edit: "Edit {name}",
    added: "Added {name}",
    ticketFull: "The ticket is full. Charge it before adding more.",
    chooseExactly: "Choose {n}",
    chooseUpTo: "Choose up to {n}",
    chooseAtLeast: "Choose at least {n}",
    required: "Required",
    note: "Note",
    quantity: "Quantity",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    remove: "Remove",
    close: "Close",
    add: "Add · {price}",
    save: "Save · {price}",
    ticket: "Ticket",
    emptyTicket: "Tap an item to add it.",
    clear: "Clear",
    goneName: "Item no longer offered",
    gone: "No longer on the menu.",
    optionsChanged: "The choices have changed. Edit or remove it.",
    blocked: "Fix or remove the unavailable lines to charge.",
    service: "Here or take away",
    dineIn: "Eat here",
    takeaway: "Take away",
    customer: "Customer name (optional)",
    ticketNote: "Note for the order (optional)",
    total: "Total",
    received: "Cash received",
    exact: "Exact",
    change: "Change",
    short: "Still short",
    charge: "Charge {price}",
    charging: "Charging…",
    failed: "No answer. Charge again without changing the ticket: it won't be recorded twice.",
    done: "Sale complete",
    stillOwed: "Still to collect",
    print: "Print receipt",
    newTicket: "New ticket",
    receipt: "Receipt",
    reference: "Order",
    thanks: "Thank you",
  },
  ar: {
    menu: "قائمة الطعام",
    search: "ابحث في القائمة",
    categories: "الأقسام",
    all: "الكل",
    noMatch: "لا توجد نتائج مطابقة.",
    soldOut: "نفدت الكمية",
    options: "خيارات {name}",
    edit: "تعديل {name}",
    added: "أضيف {name}",
    ticketFull: "امتلأت الفاتورة. حصّلها قبل إضافة المزيد.",
    chooseExactly: "اختر {n}",
    chooseUpTo: "اختر حتى {n}",
    chooseAtLeast: "اختر {n} على الأقل",
    required: "مطلوب",
    note: "ملاحظة",
    quantity: "الكمية",
    decrease: "إنقاص الكمية",
    increase: "زيادة الكمية",
    remove: "حذف",
    close: "إغلاق",
    add: "أضف · {price}",
    save: "احفظ · {price}",
    ticket: "الفاتورة",
    emptyTicket: "اضغط على صنف لإضافته.",
    clear: "مسح",
    goneName: "صنف لم يعد متاحًا",
    gone: "لم يعد في القائمة.",
    optionsChanged: "تغيّرت الخيارات. عدّل الصنف أو احذفه.",
    blocked: "عدّل الأصناف غير المتاحة أو احذفها لإتمام الدفع.",
    service: "في المحل أم للخارج",
    dineIn: "في المحل",
    takeaway: "للخارج",
    customer: "اسم الزبون (اختياري)",
    ticketNote: "ملاحظة على الطلب (اختياري)",
    total: "الإجمالي",
    received: "المبلغ المستلم",
    exact: "المبلغ بالضبط",
    change: "الباقي",
    short: "المبلغ ناقص",
    charge: "تحصيل {price}",
    charging: "جارٍ التحصيل…",
    failed: "لم يصل رد. أعد التحصيل دون تغيير الفاتورة، ولن تُسجَّل مرتين.",
    done: "تمّت العملية",
    stillOwed: "متبقٍّ للتحصيل",
    print: "طباعة الإيصال",
    newTicket: "فاتورة جديدة",
    receipt: "إيصال",
    reference: "طلب رقم",
    thanks: "شكرًا لكم",
  },
}
