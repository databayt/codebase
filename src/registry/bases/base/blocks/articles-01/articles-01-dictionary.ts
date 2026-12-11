import { type ArticlesDictionary } from "@/registry/bases/base/blocks/articles-01/components/articles-01"

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&h=480&q=70`

const covers = [
  img("photo-1499750310107-5fef28a66643"),
  img("photo-1499951360447-b19be8fe80f5"),
  img("photo-1498050108023-c5249f4df085"),
  img("photo-1460925895917-afdab827c52f"),
  img("photo-1521737604893-d14cc237f11d"),
  img("photo-1515378791036-0648a3ef77b2"),
]

export const dictionary: Record<"en" | "ar", ArticlesDictionary> = {
  en: {
    eyebrow: "Articles",
    title: "From the blog",
    description: "Essays and notes on the ideas behind the work.",
    featured: [
      {
        title: "Why reform has to start with culture",
        description:
          "Policy alone rarely changes a society. Habits, stories and shared expectations matter just as much.",
        href: "#article-1",
        image: covers[0],
        author: "Sara Haddad",
        date: "April 18, 2026",
      },
      {
        title: "Reading notes: why leaders mislead",
        description:
          "A short review of a book on power, incentives and the small compromises that grow into big ones.",
        href: "#article-2",
        image: covers[1],
        author: "Omar Nasser",
        date: "April 14, 2026",
      },
      {
        title: "Solidarity in production, not only in consumption",
        description:
          "Neighbors already share meals and favors. What if they shared workshops, tools and risk too?",
        href: "#article-3",
        image: covers[2],
        author: "Lina Farouk",
        date: "March 30, 2026",
      },
    ],
    recent: {
      title: "Recent articles",
      items: [
        { title: "Lessons from our first year of listening sessions", description: "What we heard, what surprised us, and what we changed as a result.", href: "#article-4", image: covers[3], author: "Yusuf Karim", date: "March 21, 2026" },
        { title: "A field guide to running a good meeting", description: "Practical habits that keep meetings short, fair and worth attending.", href: "#article-5", image: covers[4], author: "Sara Haddad", date: "March 9, 2026" },
        { title: "Working across cities without losing the thread", description: "How distributed teams keep context, trust and momentum.", href: "#article-6", image: covers[5], author: "Omar Nasser", date: "February 27, 2026" },
      ],
    },
  },
  ar: {
    eyebrow: "مقالات",
    title: "من المدونة",
    description: "مقالات وملاحظات حول الأفكار التي يقوم عليها العمل.",
    featured: [
      {
        title: "لماذا يبدأ الإصلاح من الثقافة",
        description: "السياسات وحدها نادراً ما تغيّر مجتمعاً. فالعادات والقصص والتوقعات المشتركة لا تقل أهمية.",
        href: "#article-1",
        image: covers[0],
        author: "سارة حداد",
        date: "18 أبريل 2026",
      },
      {
        title: "قراءة في كتاب: لماذا يضلل القادة؟",
        description: "مراجعة قصيرة لكتاب عن السلطة والحوافز والتنازلات الصغيرة التي تكبر مع الوقت.",
        href: "#article-2",
        image: covers[1],
        author: "عمر ناصر",
        date: "14 أبريل 2026",
      },
      {
        title: "التضامن في الإنتاج وليس في الاستهلاك فقط",
        description: "الجيران يتشاركون الطعام والمعروف أصلاً. فماذا لو تشاركوا الورش والأدوات والمخاطرة أيضاً؟",
        href: "#article-3",
        image: covers[2],
        author: "لينا فاروق",
        date: "30 مارس 2026",
      },
    ],
    recent: {
      title: "أحدث المقالات",
      items: [
        { title: "دروس من عامنا الأول في جلسات الاستماع", description: "ما سمعناه وما فاجأنا وما غيّرناه نتيجة لذلك.", href: "#article-4", image: covers[3], author: "يوسف كريم", date: "21 مارس 2026" },
        { title: "دليل ميداني لإدارة اجتماع جيد", description: "عادات عملية تُبقي الاجتماعات قصيرة وعادلة وتستحق الحضور.", href: "#article-5", image: covers[4], author: "سارة حداد", date: "9 مارس 2026" },
        { title: "العمل بين المدن دون أن يضيع الخيط", description: "كيف تحافظ الفرق الموزعة على السياق والثقة والزخم.", href: "#article-6", image: covers[5], author: "عمر ناصر", date: "27 فبراير 2026" },
      ],
    },
  },
}
