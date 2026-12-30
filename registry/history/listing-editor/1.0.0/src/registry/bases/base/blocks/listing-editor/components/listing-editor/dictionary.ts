import type { Section } from "./logic"
import type { FieldId } from "./types"

export type ListingLang = "en" | "ar"

export type ListingStrings = {
  newListing: string
  untitled: string
  draft: string
  published: string
  sections: Record<Section, string>
  sectionsLabel: string
  fields: Record<FieldId, string>
  choose: string
  addressNote: string
  less: string
  more: string
  photoHint: string
  addPhotos: string
  notImage: string
  /** {n} is replaced. */
  tooMany: string
  cover: string
  makeCover: string
  earlier: string
  later: string
  remove: string
  photoText: string
  /** {n} is replaced. */
  photoName: string
  uploading: string
  uploadFailed: string
  retry: string
  priceHint: string
  discountHint: string
  example: string
  /** {n} is replaced. */
  forNights: string
  /** {n} is replaced. */
  percentOff: string
  problems: Record<"price" | "discount" | "nights", string>
  previous: string
  next: string
  save: string
  saving: string
  unsaved: string
  allSaved: string
  saved: string
  failed: string
  publish: string
  publishing: string
  unpublish: string
  unpublishing: string
  nowPublished: string
  nowDraft: string
  saveFirst: string
  missingTitle: string
  nothingMissing: string
  yes: string
  no: string
  empty: string
  conflictTitle: string
  conflictText: string
  keepMine: string
  useTheirs: string
  merged: string
  /** {fields} is replaced. */
  bothChanged: string
}

export const LISTING_DICTIONARY: Record<ListingLang, ListingStrings> = {
  en: {
    newListing: "New listing",
    untitled: "Listing without a title",
    draft: "Draft",
    published: "Published",
    sections: {
      basics: "Basics",
      place: "Place",
      rooms: "Rooms",
      amenities: "Amenities",
      photos: "Photos",
      price: "Price",
      rules: "Rules",
      review: "Review",
    },
    sectionsLabel: "Parts of the listing",
    fields: {
      title: "Title",
      description: "Description",
      type: "Kind of place",
      street: "Street and number",
      city: "Town or city",
      region: "State or region",
      postcode: "Postal code",
      country: "Country",
      guests: "Guests it sleeps",
      bedrooms: "Bedrooms",
      beds: "Beds",
      bathrooms: "Bathrooms",
      amenities: "What guests can use",
      photos: "Photos",
      price: "Price per night",
      weeklyDiscount: "Weekly discount, percent",
      monthlyDiscount: "Monthly discount, percent",
      minNights: "Fewest nights",
      arriveAfter: "Arrive after",
      leaveBefore: "Leave before",
      pets: "Pets are welcome",
      smoking: "Smoking is allowed",
      parties: "Parties are allowed",
      houseRules: "Anything else guests should know",
    },
    choose: "Choose one",
    addressNote: "Written address only. Share it with guests as your own rules allow.",
    less: "Fewer",
    more: "More",
    photoHint: "The first photo is the cover. Drag, or use the arrows to reorder.",
    addPhotos: "Add photos",
    notImage: "Only image files can be added.",
    tooMany: "A listing holds up to {n} photos.",
    cover: "Cover",
    makeCover: "Use as cover",
    earlier: "Move earlier",
    later: "Move later",
    remove: "Remove",
    photoText: "What the photo shows",
    photoName: "Photo {n}",
    uploading: "Uploading",
    uploadFailed: "This photo did not upload.",
    retry: "Try again",
    priceHint: "In digits, such as 80 or 12.50.",
    discountHint: "From 0 to 90. Weekly starts at 7 nights and monthly at 28.",
    example: "What a guest would pay",
    forNights: "Nights: {n}",
    percentOff: "{n}% off",
    problems: {
      price: "Write a price above zero in digits, such as 80 or 12.50.",
      discount: "Write a whole number from 0 to 90.",
      nights: "Write a whole number from 1 to 365.",
    },
    previous: "Previous",
    next: "Next",
    save: "Save",
    saving: "Saving",
    unsaved: "Changes not saved",
    allSaved: "Nothing waiting to be saved",
    saved: "Saved.",
    failed: "That did not go through. Your changes are still here.",
    publish: "Publish",
    publishing: "Publishing",
    unpublish: "Unpublish",
    unpublishing: "Unpublishing",
    nowPublished: "The listing is published.",
    nowDraft: "The listing is a draft again.",
    saveFirst: "Save your changes first.",
    missingTitle: "Still needed before publishing",
    nothingMissing: "Everything needed is here.",
    yes: "Yes",
    no: "No",
    empty: "Not filled in",
    conflictTitle: "Someone saved a newer copy",
    conflictText: "Nothing was overwritten. Choose what happens to your changes.",
    keepMine: "Keep my changes on top",
    useTheirs: "Drop mine and load theirs",
    merged: "Your changes now sit on the newer copy. Check them, then save.",
    bothChanged: "Changed in both, yours kept: {fields}",
  },
  ar: {
    newListing: "إعلان جديد",
    untitled: "إعلان بلا عنوان",
    draft: "مسودة",
    published: "منشور",
    sections: {
      basics: "الأساسيات",
      place: "الموقع",
      rooms: "الغرف",
      amenities: "المرافق",
      photos: "الصور",
      price: "السعر",
      rules: "الشروط",
      review: "المراجعة",
    },
    sectionsLabel: "أقسام الإعلان",
    fields: {
      title: "العنوان",
      description: "الوصف",
      type: "نوع المكان",
      street: "الشارع والرقم",
      city: "المدينة أو البلدة",
      region: "الولاية أو المنطقة",
      postcode: "الرمز البريدي",
      country: "الدولة",
      guests: "عدد الضيوف المتاح",
      bedrooms: "غرف النوم",
      beds: "الأسرّة",
      bathrooms: "الحمّامات",
      amenities: "ما يمكن للضيوف استعماله",
      photos: "الصور",
      price: "سعر الليلة",
      weeklyDiscount: "خصم الأسبوع بالمئة",
      monthlyDiscount: "خصم الشهر بالمئة",
      minNights: "أقل عدد ليالٍ",
      arriveAfter: "الوصول بعد الساعة",
      leaveBefore: "المغادرة قبل الساعة",
      pets: "يُسمح بالحيوانات الأليفة",
      smoking: "يُسمح بالتدخين",
      parties: "تُسمح الحفلات",
      houseRules: "أمور أخرى يحسن أن يعرفها الضيف",
    },
    choose: "اختر",
    addressNote: "العنوان كتابةً فقط. أطلع الضيوف عليه وفق ما تراه مناسبًا.",
    less: "أقل",
    more: "أكثر",
    photoHint: "الصورة الأولى هي صورة الغلاف. اسحب الصور أو استخدم الأسهم لترتيبها.",
    addPhotos: "أضف صورًا",
    notImage: "يمكن إضافة ملفات الصور فقط.",
    tooMany: "يتسع الإعلان لعدد من الصور أقصاه {n}.",
    cover: "الغلاف",
    makeCover: "اجعلها الغلاف",
    earlier: "قدّمها",
    later: "أخّرها",
    remove: "حذف",
    photoText: "ماذا تُظهر الصورة",
    photoName: "الصورة {n}",
    uploading: "جارٍ الرفع",
    uploadFailed: "لم تُرفع هذه الصورة.",
    retry: "أعد المحاولة",
    priceHint: "بالأرقام، مثل 80 أو 12.50.",
    discountHint: "من 0 إلى 90. يبدأ خصم الأسبوع من 7 ليالٍ وخصم الشهر من 28.",
    example: "ما سيدفعه الضيف",
    forNights: "عدد الليالي: {n}",
    percentOff: "خصم {n}%",
    problems: {
      price: "اكتب سعرًا أكبر من صفر بالأرقام، مثل 80 أو 12.50.",
      discount: "اكتب عددًا صحيحًا من 0 إلى 90.",
      nights: "اكتب عددًا صحيحًا من 1 إلى 365.",
    },
    previous: "السابق",
    next: "التالي",
    save: "حفظ",
    saving: "جارٍ الحفظ",
    unsaved: "تغييرات لم تُحفظ",
    allSaved: "لا شيء ينتظر الحفظ",
    saved: "تم الحفظ.",
    failed: "لم تنجح العملية، وما غيّرته ما زال هنا.",
    publish: "انشر",
    publishing: "جارٍ النشر",
    unpublish: "ألغِ النشر",
    unpublishing: "جارٍ إلغاء النشر",
    nowPublished: "الإعلان منشور الآن.",
    nowDraft: "عاد الإعلان مسودة.",
    saveFirst: "احفظ تغييراتك أولًا.",
    missingTitle: "ما ينقص قبل النشر",
    nothingMissing: "اكتمل كل المطلوب.",
    yes: "نعم",
    no: "لا",
    empty: "لم يُملأ",
    conflictTitle: "هناك نسخة أحدث حُفظت",
    conflictText: "لم يُستبدل شيء. اختر مصير تغييراتك.",
    keepMine: "أبقِ تغييراتي فوقها",
    useTheirs: "تجاهل تغييراتي وحمّل الأحدث",
    merged: "صارت تغييراتك فوق النسخة الأحدث. راجعها ثم احفظ.",
    bothChanged: "تغيّر في النسختين وأُبقيت نسختك من: {fields}",
  },
}
