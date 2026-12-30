export type OrderMenuLang = "en" | "ar"

export type OrderMenuStrings = {
  menu: string
  categories: string
  empty: string
  soldOut: string
  /** {n} is replaced in these three. */
  chooseExactly: string
  chooseUpTo: string
  chooseAtLeast: string
  required: string
  note: string
  notePlaceholder: string
  quantity: string
  decrease: string
  increase: string
  close: string
  /** {price} is replaced. */
  add: string
  /** {name} is replaced. */
  added: string
  cartFull: string
  viewOrder: string
  yourOrder: string
  cartEmpty: string
  back: string
  remove: string
  goneName: string
  gone: string
  optionsChanged: string
  blocked: string
  details: string
  name: string
  phone: string
  how: string
  pickup: string
  delivery: string
  address: string
  orderNote: string
  needName: string
  needPhone: string
  needAddress: string
  subtotal: string
  deliveryFee: string
  total: string
  /** {price} is replaced. */
  place: string
  placing: string
  failed: string
  doneTitle: string
  doneText: string
  /** {ref} is replaced. */
  reference: string
  newOrder: string
}

export const ORDER_MENU_DICTIONARY: Record<OrderMenuLang, OrderMenuStrings> = {
  en: {
    menu: "Menu",
    categories: "Categories",
    empty: "The menu is being updated.",
    soldOut: "Sold out",
    chooseExactly: "Choose {n}",
    chooseUpTo: "Choose up to {n}",
    chooseAtLeast: "Choose at least {n}",
    required: "Required",
    note: "Note",
    notePlaceholder: "Anything we should know?",
    quantity: "Quantity",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    close: "Close",
    add: "Add to order · {price}",
    added: "Added {name}",
    cartFull: "Your order is full",
    viewOrder: "View order",
    yourOrder: "Your order",
    cartEmpty: "Your order is empty.",
    back: "Back to menu",
    remove: "Remove",
    goneName: "Item no longer offered",
    gone: "This is no longer on the menu.",
    optionsChanged: "The choices for this item have changed.",
    blocked: "Remove the unavailable items to continue.",
    details: "Your details",
    name: "Name",
    phone: "Phone number",
    how: "How do you want it?",
    pickup: "Pickup",
    delivery: "Delivery",
    address: "Delivery address",
    orderNote: "Note for the order (optional)",
    needName: "Enter your name.",
    needPhone: "Enter a valid phone number.",
    needAddress: "Enter the delivery address.",
    subtotal: "Subtotal",
    deliveryFee: "Delivery fee",
    total: "Total",
    place: "Place order · {price}",
    placing: "Placing your order…",
    failed: "We couldn't confirm your order. Try again: the same order won't be placed twice.",
    doneTitle: "Order received",
    doneText: "Thank you. We are getting it ready.",
    reference: "Order {ref}",
    newOrder: "Start a new order",
  },
  ar: {
    menu: "قائمة الطعام",
    categories: "الأقسام",
    empty: "يجري تحديث القائمة الآن.",
    soldOut: "نفدت الكمية",
    chooseExactly: "اختر {n}",
    chooseUpTo: "اختر حتى {n}",
    chooseAtLeast: "اختر {n} على الأقل",
    required: "مطلوب",
    note: "ملاحظة",
    notePlaceholder: "هل من شيء ينبغي أن نعرفه؟",
    quantity: "الكمية",
    decrease: "إنقاص الكمية",
    increase: "زيادة الكمية",
    close: "إغلاق",
    add: "أضف إلى الطلب · {price}",
    added: "أضيف {name}",
    cartFull: "بلغ طلبك الحد الأقصى",
    viewOrder: "عرض الطلب",
    yourOrder: "طلبك",
    cartEmpty: "طلبك فارغ.",
    back: "العودة إلى القائمة",
    remove: "حذف",
    goneName: "صنف لم يعد متاحًا",
    gone: "لم يعد هذا الصنف في القائمة.",
    optionsChanged: "تغيّرت خيارات هذا الصنف.",
    blocked: "احذف الأصناف غير المتاحة للمتابعة.",
    details: "بياناتك",
    name: "الاسم",
    phone: "رقم الهاتف",
    how: "كيف تريد استلام طلبك؟",
    pickup: "استلام من المحل",
    delivery: "توصيل",
    address: "عنوان التوصيل",
    orderNote: "ملاحظة على الطلب (اختياري)",
    needName: "اكتب اسمك.",
    needPhone: "اكتب رقم هاتف صحيحًا.",
    needAddress: "اكتب عنوان التوصيل.",
    subtotal: "المجموع الفرعي",
    deliveryFee: "رسوم التوصيل",
    total: "الإجمالي",
    place: "أرسل الطلب · {price}",
    placing: "جارٍ إرسال طلبك…",
    failed: "تعذّر تأكيد طلبك. حاول مرة أخرى، ولن يُسجَّل الطلب نفسه مرتين.",
    doneTitle: "استلمنا طلبك",
    doneText: "شكرًا لك، بدأنا تجهيزه.",
    reference: "طلب رقم {ref}",
    newOrder: "ابدأ طلبًا جديدًا",
  },
}
