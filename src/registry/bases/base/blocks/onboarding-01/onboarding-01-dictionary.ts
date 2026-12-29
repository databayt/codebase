import { type OnboardingDictionary } from "@/registry/bases/base/blocks/onboarding-01/components/onboarding-01"

export const dictionary: Record<"en" | "ar", OnboardingDictionary> = {
  en: {
    heading: "Set up your place",
    exit: "Save and exit",
    back: "Back",
    next: "Next",
    finish: "Publish",
    edit: "Edit",
    increase: "Increase",
    decrease: "Decrease",
    progress: "Step {step} of {total}",
    minimum: "At least {count} characters",
    typeLabel: "Type of place",
    steps: {
      type: { title: "What kind of place is it?", description: "Pick the option that describes it best." },
      counts: { title: "Share the basics", description: "You can add more detail later." },
      details: { title: "Give it a name and a story", description: "Short names work best. Say what makes it special." },
      review: { title: "Check everything over", description: "You can still edit any part before publishing." },
    },
    types: [
      { id: "house", title: "House", description: "A whole home of its own" },
      { id: "apartment", title: "Apartment", description: "A unit in a shared building" },
      { id: "room", title: "Private room", description: "A room inside your home" },
      { id: "camp", title: "Camp", description: "Tents or cabins outdoors" },
    ],
    counts: { guests: "Guests", bedrooms: "Bedrooms", beds: "Beds", bathrooms: "Bathrooms" },
    fields: {
      title: { label: "Title", placeholder: "Bright apartment near the market" },
      description: { label: "Description", placeholder: "Tell guests what they will enjoy about staying here." },
    },
    done: {
      title: "Your place is ready",
      description: "We saved your details. You can change them at any time.",
      restart: "Start again",
    },
  },
  ar: {
    heading: "جهّز مكانك",
    exit: "حفظ وخروج",
    back: "رجوع",
    next: "التالي",
    finish: "نشر",
    edit: "تعديل",
    increase: "زيادة",
    decrease: "إنقاص",
    progress: "الخطوة {step} من {total}",
    minimum: "الحد الأدنى للأحرف: {count}",
    typeLabel: "نوع المكان",
    steps: {
      type: { title: "ما نوع مكانك؟", description: "اختر الخيار الأقرب إلى وصفه." },
      counts: { title: "شاركنا الأساسيات", description: "يمكنك إضافة مزيد من التفاصيل لاحقًا." },
      details: { title: "امنحه اسمًا وحكاية", description: "الأسماء القصيرة أفضل. اذكر ما يميّزه." },
      review: { title: "راجع كل شيء", description: "لا يزال بإمكانك تعديل أي جزء قبل النشر." },
    },
    types: [
      { id: "house", title: "منزل", description: "بيت كامل مستقل" },
      { id: "apartment", title: "شقة", description: "وحدة ضمن مبنى مشترك" },
      { id: "room", title: "غرفة خاصة", description: "غرفة داخل منزلك" },
      { id: "camp", title: "مخيم", description: "خيام أو أكواخ في الطبيعة" },
    ],
    counts: { guests: "الضيوف", bedrooms: "غرف النوم", beds: "الأسرّة", bathrooms: "الحمّامات" },
    fields: {
      title: { label: "العنوان", placeholder: "شقة مضيئة قرب السوق" },
      description: { label: "الوصف", placeholder: "أخبر الضيوف بما سيستمتعون به أثناء إقامتهم." },
    },
    done: {
      title: "مكانك جاهز",
      description: "حفظنا بياناتك، ويمكنك تغييرها في أي وقت.",
      restart: "ابدأ من جديد",
    },
  },
}
