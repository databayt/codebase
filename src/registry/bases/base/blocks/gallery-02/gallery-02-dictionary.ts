import type { PinnedGalleryDictionary } from "@/registry/bases/base/blocks/gallery-02/components/gallery-02"
import { art } from "@/registry/bases/base/blocks/gallery-02/components/gallery-02-art"

export const dictionary: Record<"en" | "ar", PinnedGalleryDictionary> = {
  en: {
    kicker: "Landscape series",
    title: "Before the Wind Gets Up",
    statement:
      "Six places, each photographed in the few still minutes when the air has not yet started to move.",
    hint: "Keep scrolling to walk the series",
    end: "End of the series",
    rowLabel: "Photographs in the series",
    openPlate: "Open photograph {number}: {title}",
    viewerLabel: "Photograph viewer",
    thumbsLabel: "All photographs",
    showPlate: "Show {title}",
    close: "Close",
    position: "Photograph {current} of {total}",
    plates: [
      { id: "dunes", title: "Soft Edge", place: "Northern dunes", time: "06:10", note: "The crest holds one clean line before the first gust.", alt: "Sand dunes under a low pale sun", src: art("dunes") },
      { id: "lake", title: "Second Mountain", place: "High lake", time: "05:45", note: "For a quarter of an hour the water keeps a perfect copy.", alt: "A snowy mountain reflected in a still lake", src: art("lake") },
      { id: "forest", title: "Slow Morning", place: "Pine valley", time: "07:20", note: "Mist sorts the trees into near, far and farther.", alt: "Layers of pine trees in mist", src: art("forest") },
      { id: "stacks", title: "Low Tide, Late", place: "Western shore", time: "18:55", note: "The sea goes quiet just as the colour arrives.", alt: "Rock stacks in the sea at sunset", src: art("stacks") },
      { id: "salt", title: "Ruled Ground", place: "Salt flat", time: "06:35", note: "Cracks run to the horizon like lines on a page.", alt: "A pale salt flat with cracks running to the horizon", src: art("salt") },
      { id: "peak", title: "Night Watch", place: "Upper ridge", time: "02:15", note: "Cold air, no cloud, and a moon bright enough to work by.", alt: "A snow peak under the moon and stars", src: art("peak") },
    ],
  },
  ar: {
    kicker: "سلسلة مناظر طبيعية",
    title: "قبل أن تهبّ الريح",
    statement:
      "ستة أمكنة، صُوّر كلٌّ منها في الدقائق الساكنة القليلة التي لم يتحرك فيها الهواء بعد.",
    hint: "واصل التمرير لتسير مع السلسلة",
    end: "نهاية السلسلة",
    rowLabel: "صور السلسلة",
    openPlate: "افتح الصورة {number}: {title}",
    viewerLabel: "عارض الصور",
    thumbsLabel: "كل الصور",
    showPlate: "اعرض «{title}»",
    close: "إغلاق",
    position: "الصورة {current} من {total}",
    plates: [
      { id: "dunes", title: "حافة ناعمة", place: "كثبان الشمال", time: "٠٦:١٠", note: "تحتفظ القمة بخطٍّ صافٍ واحد قبل أول هبّة.", alt: "كثبان رملية تحت شمس منخفضة شاحبة", src: art("dunes") },
      { id: "lake", title: "الجبل الثاني", place: "البحيرة العالية", time: "٠٥:٤٥", note: "ربع ساعة يحفظ فيها الماء نسخة لا عيب فيها.", alt: "جبل مكلل بالثلج ينعكس على بحيرة ساكنة", src: art("lake") },
      { id: "forest", title: "صباح متمهّل", place: "وادي الصنوبر", time: "٠٧:٢٠", note: "يرتّب الضباب الأشجار: قريبة، فبعيدة، فأبعد.", alt: "صفوف من أشجار الصنوبر في الضباب", src: art("forest") },
      { id: "stacks", title: "جَزْرٌ متأخر", place: "الساحل الغربي", time: "١٨:٥٥", note: "يهدأ البحر لحظة وصول اللون.", alt: "صخور قائمة في البحر عند الغروب", src: art("stacks") },
      { id: "salt", title: "أرض مسطّرة", place: "السبخة", time: "٠٦:٣٥", note: "تمتد الشقوق إلى الأفق كأسطر على صفحة.", alt: "سبخة ملحية شاحبة تمتد شقوقها إلى الأفق", src: art("salt") },
      { id: "peak", title: "حارس الليل", place: "الحافة العليا", time: "٠٢:١٥", note: "هواء بارد، وسماء بلا غيم، وقمر يكفي ضوؤه للعمل.", alt: "قمة ثلجية تحت القمر والنجوم", src: art("peak") },
    ],
  },
}
