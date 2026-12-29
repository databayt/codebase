import type { Product02Dictionary } from "@/registry/bases/base/blocks/product-02/components/product-02"

// id, category, colour, price, previous price, age rank, badge
const catalog: [string, string, string, number, number, number, number][] = [
  ["tee", "tops", "white", 18, 0, 3, -1],
  ["shirt", "tops", "blue", 44, 0, 9, 0],
  ["knit", "tops", "green", 62, 78, 5, 1],
  ["sweat", "tops", "black", 48, 0, 1, -1],
  ["chino", "bottoms", "brown", 54, 0, 4, -1],
  ["jean", "bottoms", "blue", 68, 0, 10, 0],
  ["short", "bottoms", "green", 30, 38, 2, 1],
  ["jogger", "bottoms", "black", 42, 0, 6, -1],
  ["jacket", "outerwear", "green", 96, 120, 11, 1],
  ["coat", "outerwear", "brown", 168, 0, 12, 0],
  ["gilet", "outerwear", "black", 72, 0, 7, -1],
  ["shell", "outerwear", "white", 110, 0, 8, -1],
]

const items = (
  copy: string[][],
  badges: string[]
): Product02Dictionary["items"] =>
  catalog.map(([id, category, color, price, was, added, badge], index) => ({
    id,
    price,
    added,
    compareAt: was || undefined,
    badge: badges[badge],
    name: copy[index][0],
    subtitle: copy[index][1],
    href: `#${id}`,
    tags: { category: [category], color: [color] },
  }))

export const dictionary: Record<"en" | "ar", Product02Dictionary> = {
  en: {
    title: "Clothing",
    results: { one: "{count} product", other: "{count} products" },
    filtersLabel: "Filters",
    showFilters: "Show filters",
    hideFilters: "Hide filters",
    closeFilters: "Close filters",
    apply: "Show results",
    clear: "Clear filters",
    sortLabel: "Sort by",
    sorts: {
      featured: "Featured",
      newest: "Newest",
      "price-asc": "Price: low to high",
      "price-desc": "Price: high to low",
    },
    currency: "USD",
    compareAtLabel: "Was",
    groups: [
      {
        id: "category",
        label: "Category",
        options: [
          { id: "tops", label: "Tops" },
          { id: "bottoms", label: "Bottoms" },
          { id: "outerwear", label: "Outerwear" },
        ],
      },
      {
        id: "color",
        label: "Colour",
        options: [
          { id: "black", label: "Black" },
          { id: "white", label: "White" },
          { id: "blue", label: "Blue" },
          { id: "green", label: "Green" },
          { id: "brown", label: "Brown" },
        ],
      },
      {
        id: "price",
        label: "Price",
        options: [
          { id: "low", label: "Under $50", max: 50 },
          { id: "mid", label: "$50 to $100", min: 50, max: 100 },
          { id: "high", label: "$100 and over", min: 100 },
        ],
      },
    ],
    items: items([
      ["Everyday cotton tee", "Soft jersey"],
      ["Linen shirt", "Relaxed fit"],
      ["Ribbed knit", "Merino blend"],
      ["Crew sweatshirt", "Brushed inside"],
      ["Straight chino", "Mid rise"],
      ["Wide leg jeans", "Rigid denim"],
      ["Utility shorts", "Cargo pockets"],
      ["Tapered joggers", "Stretch fleece"],
      ["Field jacket", "Water resistant"],
      ["Long wool coat", "Fully lined"],
      ["Padded gilet", "Packs small"],
      ["Rain shell", "Taped seams"],
    ], ["New", "Sale"]),
    empty: { title: "Nothing matches", description: "Try removing a filter or two." },
  },
  ar: {
    title: "الملابس",
    results: {
      zero: "لا توجد منتجات",
      one: "منتج واحد",
      two: "منتجان",
      few: "{count} منتجات",
      many: "{count} منتجًا",
      other: "{count} منتج",
    },
    filtersLabel: "التصفية",
    showFilters: "إظهار التصفية",
    hideFilters: "إخفاء التصفية",
    closeFilters: "إغلاق التصفية",
    apply: "عرض النتائج",
    clear: "مسح التصفية",
    sortLabel: "الترتيب حسب",
    sorts: {
      featured: "مختارات",
      newest: "الأحدث",
      "price-asc": "السعر: من الأقل",
      "price-desc": "السعر: من الأعلى",
    },
    currency: "USD",
    compareAtLabel: "كان",
    groups: [
      {
        id: "category",
        label: "الفئة",
        options: [
          { id: "tops", label: "القطع العلوية" },
          { id: "bottoms", label: "القطع السفلية" },
          { id: "outerwear", label: "الملابس الخارجية" },
        ],
      },
      {
        id: "color",
        label: "اللون",
        options: [
          { id: "black", label: "أسود" },
          { id: "white", label: "أبيض" },
          { id: "blue", label: "أزرق" },
          { id: "green", label: "أخضر" },
          { id: "brown", label: "بني" },
        ],
      },
      {
        id: "price",
        label: "السعر",
        options: [
          { id: "low", label: "أقل من 50 دولارًا", max: 50 },
          { id: "mid", label: "من 50 إلى 100 دولار", min: 50, max: 100 },
          { id: "high", label: "100 دولار فأكثر", min: 100 },
        ],
      },
    ],
    items: items([
      ["تيشيرت قطني يومي", "جيرسيه ناعم"],
      ["قميص كتان", "قصة مريحة"],
      ["كنزة مضلّعة", "مزيج صوف ناعم"],
      ["سترة قطنية", "بطانة وبرية"],
      ["بنطال تشينو", "خصر متوسط"],
      ["جينز بساق واسعة", "دنيم متين"],
      ["شورت عملي", "جيوب جانبية"],
      ["بنطال رياضي", "قماش مرن"],
      ["جاكيت ميداني", "مقاوم للماء"],
      ["معطف صوفي طويل", "مبطّن بالكامل"],
      ["صدرية مبطّنة", "تُطوى بسهولة"],
      ["جاكيت مطر", "درزات محكمة"],
    ], ["جديد", "تخفيض"]),
    empty: { title: "لا توجد نتائج مطابقة", description: "جرّب إزالة بعض خيارات التصفية." },
  },
}
