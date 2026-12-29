import type {
  Product01Color,
  Product01Dictionary,
  Product01Tone,
} from "@/registry/bases/base/blocks/product-01/components/product-01"

const sizes = ["XS", "S", "M", "L", "XL", "XXL"]

const colors = (names: string[], views: string[]): Product01Color[] =>
  (
    [
      ["stone", ["XS"]],
      ["emerald", ["S", "XXL"]],
      ["sky", []],
      ["amber", ["M", "L"]],
    ] as [Product01Tone, string[]][]
  ).map(([tone, soldOut], index) => ({
    id: tone,
    tone,
    name: names[index],
    soldOut,
    images: views.map((label) => ({ label })),
  }))

export const dictionary: Record<"en" | "ar", Product01Dictionary> = {
  en: {
    id: "overshirt",
    name: "Relaxed cotton overshirt",
    category: "Unisex layers",
    price: 64,
    compareAt: 80,
    currency: "USD",
    compareAtLabel: "Was",
    rating: { value: 4.4, count: 128, label: "Rated {value} out of {max}" },
    galleryLabel: "Product images",
    colorLabel: "Colour",
    colors: colors(["Stone", "Forest", "Lake", "Ochre"], ["Front", "Back", "Fabric", "Worn"]),
    sizeLabel: "Choose a size",
    sizes,
    soldOutLabel: "sold out",
    sizeGuide: { label: "Size guide", href: "#size-guide" },
    sizeRequired: "Please choose a size first.",
    addToBag: "Add to bag",
    added: "Added to your bag.",
    favorite: "Save to favourites",
    details: [
      {
        title: "Description",
        body: ["A midweight overshirt that works open over a tee or buttoned on its own. Cut roomy through the shoulders, with two chest pockets."],
      },
      { title: "Materials and care", body: ["100% cotton twill.", "Machine wash cold and dry flat."] },
      {
        title: "Delivery and returns",
        body: ["Standard delivery takes three to five working days. Unworn items can be returned within 30 days."],
      },
    ],
  },
  ar: {
    id: "overshirt",
    name: "قميص قطني واسع يُلبس كجاكيت",
    category: "طبقات للجنسين",
    price: 64,
    compareAt: 80,
    currency: "USD",
    compareAtLabel: "كان",
    rating: { value: 4.4, count: 128, label: "التقييم {value} من {max}" },
    galleryLabel: "صور المنتج",
    colorLabel: "اللون",
    colors: colors(["حجري", "أخضر غابي", "أزرق", "مغرة"], ["الأمام", "الخلف", "القماش", "عند اللبس"]),
    sizeLabel: "اختر المقاس",
    sizes,
    soldOutLabel: "نفد",
    sizeGuide: { label: "دليل المقاسات", href: "#size-guide" },
    sizeRequired: "اختر المقاس أولًا من فضلك.",
    addToBag: "أضف إلى الحقيبة",
    added: "أُضيف إلى حقيبتك.",
    favorite: "احفظ في المفضلة",
    details: [
      {
        title: "الوصف",
        body: ["قميص متوسط السماكة تلبسه مفتوحًا فوق تيشيرت أو مزررًا وحده. قصته مريحة عند الكتفين وله جيبان على الصدر."],
      },
      { title: "الخامة والعناية", body: ["قماش تويل قطني 100%.", "يُغسل في الغسالة بماء بارد ويُجفف مفرودًا."] },
      {
        title: "التوصيل والإرجاع",
        body: ["يستغرق التوصيل العادي من ثلاثة إلى خمسة أيام عمل، ويمكن إرجاع القطع غير الملبوسة خلال 30 يومًا."],
      },
    ],
  },
}
