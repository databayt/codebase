import { type EventDictionary } from "@/registry/bases/base/blocks/event-01/components/event-01"

export const dictionary: Record<"en" | "ar", EventDictionary> = {
  en: {
    title: "Upcoming events",
    description: "Meet us in person",
    listLabel: "Event schedule",
    featured: {
      title: "Annual Community Conference",
      location: "Riverside Hall, Central City",
      date: "June 15, 2027",
      time: "6:00 pm",
      target: "2027-06-15T18:00:00",
    },
    countdown: {
      label: "Time until the conference",
      units: {
        days: "Days",
        hours: "Hours",
        minutes: "Minutes",
        seconds: "Seconds",
      },
    },
    events: [
      {
        day: "15",
        month: "June",
        title: "Annual Community Conference",
        time: "10 am - 4 pm",
        location: "Riverside Hall, Central City",
        state: "featured",
      },
      {
        day: "28",
        month: "June",
        title: "Open seminar on local development",
        time: "5 pm - 8 pm",
        location: "City University, Main Campus",
      },
      {
        day: "10",
        month: "July",
        title: "Youth forum and workshops",
        time: "2 pm - 7 pm",
        location: "Harbor Club, Eastport",
      },
      {
        day: "23",
        month: "May",
        title: "Neighborhood leaders meetup",
        time: "4 pm - 9 pm",
        location: "Conference Center, Midtown",
        state: "past",
      },
    ],
  },
  ar: {
    title: "الفعاليات القادمة",
    description: "نلتقي بكم وجهاً لوجه",
    listLabel: "جدول الفعاليات",
    featured: {
      title: "المؤتمر السنوي للمجتمع",
      location: "قاعة الواجهة النهرية، وسط المدينة",
      date: "15 يونيو 2027",
      time: "6:00 مساءً",
      target: "2027-06-15T18:00:00",
    },
    countdown: {
      label: "الوقت المتبقي للمؤتمر",
      units: {
        days: "يوم",
        hours: "ساعة",
        minutes: "دقيقة",
        seconds: "ثانية",
      },
    },
    events: [
      {
        day: "15",
        month: "يونيو",
        title: "المؤتمر السنوي للمجتمع",
        time: "10 ص - 4 م",
        location: "قاعة الواجهة النهرية، وسط المدينة",
        state: "featured",
      },
      {
        day: "28",
        month: "يونيو",
        title: "ندوة مفتوحة حول التنمية المحلية",
        time: "5 م - 8 م",
        location: "جامعة المدينة، الحرم الرئيسي",
      },
      {
        day: "10",
        month: "يوليو",
        title: "ملتقى الشباب وورش العمل",
        time: "2 م - 7 م",
        location: "نادي الميناء، الشاطئ الشرقي",
      },
      {
        day: "23",
        month: "مايو",
        title: "لقاء قادة الأحياء",
        time: "4 م - 9 م",
        location: "مركز المؤتمرات، المدينة الوسطى",
        state: "past",
      },
    ],
  },
}
