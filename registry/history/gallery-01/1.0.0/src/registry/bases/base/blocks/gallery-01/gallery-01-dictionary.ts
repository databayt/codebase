import { type GalleryDictionary } from "@/registry/bases/base/blocks/gallery-01/components/gallery-01"

/** Drawn stand-in for a photo: a wall, a floor, a window and one piece of furniture. */
const art = (n: number) => {
  const hue = (n * 47) % 360
  const x = 70 + ((n * 83) % 300)
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480' preserveAspectRatio='xMidYMid slice'><rect width='640' height='480' fill='hsl(${hue} 30% 82%)'/><rect y='340' width='640' height='140' fill='hsl(${hue} 22% 62%)'/><rect x='${x}' y='70' width='170' height='150' rx='8' fill='hsl(${hue} 60% 93%)'/><rect x='${420 - x / 2}' y='260' width='260' height='120' rx='24' fill='hsl(${hue} 28% 46%)'/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

type Room = { id: string; name: string; alts: string[] }

const rooms = (list: Room[]) => {
  let n = 0
  return list.map(({ id, name, alts }) => ({
    id,
    name,
    photos: alts.map((alt, i) => ({ id: `${id}-${i}`, src: art(++n), alt })),
  }))
}

export const dictionary: Record<"en" | "ar", GalleryDictionary> = {
  en: {
    title: "Sunlit apartment with a garden terrace",
    location: "Old Quarter · 2 bedrooms",
    showAll: "Show all photos",
    openPhoto: "Open photo {number}",
    tourTitle: "Photo tour",
    back: "Back",
    share: "Share",
    save: "Save",
    saved: "Saved",
    photoCount: { one: "{count} photo", other: "{count} photos" },
    rooms: rooms([
      { id: "living", name: "Living room", alts: ["Sofa facing the window", "Reading corner", "Low table and rug"] },
      { id: "kitchen", name: "Kitchen", alts: ["Counter and stove", "Dining table"] },
      { id: "bedroom", name: "Bedroom", alts: ["Double bed", "Wardrobe", "Window beside the bed"] },
      { id: "bathroom", name: "Bathroom", alts: ["Walk-in shower"] },
      { id: "terrace", name: "Terrace", alts: ["Chairs under the shade", "Plants along the wall"] },
    ]),
  },
  ar: {
    title: "شقة مشمسة بشرفة مطلة على حديقة",
    location: "الحي العتيق · غرفتا نوم",
    showAll: "عرض كل الصور",
    openPhoto: "فتح الصورة {number}",
    tourTitle: "جولة مصوّرة",
    back: "رجوع",
    share: "مشاركة",
    save: "حفظ",
    saved: "محفوظ",
    photoCount: {
      one: "صورة واحدة",
      two: "صورتان",
      few: "{count} صور",
      many: "{count} صورة",
      other: "{count} صورة",
    },
    rooms: rooms([
      { id: "living", name: "غرفة المعيشة", alts: ["أريكة تقابل النافذة", "ركن القراءة", "طاولة منخفضة وسجادة"] },
      { id: "kitchen", name: "المطبخ", alts: ["سطح العمل والموقد", "طاولة الطعام"] },
      { id: "bedroom", name: "غرفة النوم", alts: ["سرير مزدوج", "خزانة الملابس", "نافذة بجانب السرير"] },
      { id: "bathroom", name: "الحمّام", alts: ["مكان الاستحمام"] },
      { id: "terrace", name: "الشرفة", alts: ["كراسٍ تحت الظل", "نباتات بمحاذاة الجدار"] },
    ]),
  },
}
