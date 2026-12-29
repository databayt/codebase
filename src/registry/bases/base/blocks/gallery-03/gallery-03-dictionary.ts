import type { ProjectBookDictionary } from "@/registry/bases/base/blocks/gallery-03/components/gallery-03"

export const dictionary: Record<"en" | "ar", ProjectBookDictionary> = {
  en: {
    back: "All projects",
    scrollDown: "See the drawings",
    next: "Next project",
    mapLabel: "Drawing overview",
    jumpTo: "Go to drawing {number}: {title}",
    position: "Project {current} of {total}",
    projects: [
      {
        id: "court",
        scheme: "court",
        name: "Courtyard House",
        kind: "Private house · new build",
        summary: "Rooms turn their backs to the street and open onto one shaded court with a single tree.",
        facts: [
          { label: "Type", value: "House" },
          { label: "Built area", value: "240 m²" },
          { label: "Levels", value: "Two" },
          { label: "Status", value: "Completed" },
        ],
        groups: [
          {
            title: "Setting",
            note: "Where the building sits and what surrounds it.",
            sheets: [
              { id: "court-site", drawing: "site", title: "Site plan", caption: "A walled plot entered from the south side." },
            ],
          },
          {
            title: "Plans",
            note: "Two floors, drawn at the same scale.",
            sheets: [
              { id: "court-ground", drawing: "ground", title: "Ground floor", caption: "Living rooms ring the court on all four sides." },
              { id: "court-upper", drawing: "upper", title: "Upper floor", caption: "Bedrooms sit under the roof, facing inward." },
            ],
          },
          {
            title: "Elevation and section",
            note: "How it stands, and what happens inside the walls.",
            sheets: [
              { id: "court-elevation", drawing: "elevation", title: "Street elevation", caption: "Small openings outward, a deep recess at the door." },
              { id: "court-section", drawing: "section", title: "Cross section", caption: "The court draws warm air up and out." },
              { id: "court-detail", drawing: "detail", title: "Roof edge", caption: "A flat parapet with a concealed gutter." },
            ],
          },
        ],
      },
      {
        id: "pavilion",
        scheme: "pavilion",
        name: "Reading Pavilion",
        kind: "Public garden · small library",
        summary: "One long roof on slender columns, with a round quiet room held in the middle of the glass.",
        facts: [
          { label: "Type", value: "Library" },
          { label: "Built area", value: "310 m²" },
          { label: "Levels", value: "One, plus gallery" },
          { label: "Status", value: "On site" },
        ],
        groups: [
          {
            title: "Setting",
            note: "Where the building sits and what surrounds it.",
            sheets: [
              { id: "pavilion-site", drawing: "site", title: "Site plan", caption: "Set among mature trees, open on every side." },
            ],
          },
          {
            title: "Plans",
            note: "Two floors, drawn at the same scale.",
            sheets: [
              { id: "pavilion-ground", drawing: "ground", title: "Ground floor", caption: "A round reading room divides the long hall." },
              { id: "pavilion-upper", drawing: "upper", title: "Upper floor", caption: "A gallery and roof light over the round room." },
            ],
          },
          {
            title: "Elevation and section",
            note: "How it stands, and what happens inside the walls.",
            sheets: [
              { id: "pavilion-elevation", drawing: "elevation", title: "Street elevation", caption: "Glazing stands back behind the line of columns." },
              { id: "pavilion-section", drawing: "section", title: "Cross section", caption: "The roof lifts gently toward the centre." },
              { id: "pavilion-detail", drawing: "detail", title: "Roof edge", caption: "A thin timber edge that shades the glass." },
            ],
          },
        ],
      },
      {
        id: "workshop",
        scheme: "workshop",
        name: "Harbour Workshop",
        kind: "Shared workshop · reuse",
        summary: "Three bays under a saw-tooth roof bring even light to benches that are used all day.",
        facts: [
          { label: "Type", value: "Workshop" },
          { label: "Built area", value: "520 m²" },
          { label: "Levels", value: "Two" },
          { label: "Status", value: "In design" },
        ],
        groups: [
          {
            title: "Setting",
            note: "Where the building sits and what surrounds it.",
            sheets: [
              { id: "workshop-site", drawing: "site", title: "Site plan", caption: "Beside the water, with a yard for deliveries." },
            ],
          },
          {
            title: "Plans",
            note: "Two floors, drawn at the same scale.",
            sheets: [
              { id: "workshop-ground", drawing: "ground", title: "Ground floor", caption: "Three bays, one for each kind of work." },
              { id: "workshop-upper", drawing: "upper", title: "Upper floor", caption: "A light mezzanine for drawing and storage." },
            ],
          },
          {
            title: "Elevation and section",
            note: "How it stands, and what happens inside the walls.",
            sheets: [
              { id: "workshop-elevation", drawing: "elevation", title: "Street elevation", caption: "Roof lights face away from the low sun." },
              { id: "workshop-section", drawing: "section", title: "Cross section", caption: "Steep glazing throws light deep into each bay." },
              { id: "workshop-detail", drawing: "detail", title: "Roof edge", caption: "Where the sloping roof lands on the old wall." },
            ],
          },
        ],
      },
    ],
  },
  ar: {
    back: "كل المشاريع",
    scrollDown: "شاهد الرسومات",
    next: "المشروع التالي",
    mapLabel: "نظرة على الرسومات",
    jumpTo: "انتقل إلى الرسم {number}: {title}",
    position: "المشروع {current} من {total}",
    projects: [
      {
        id: "court",
        scheme: "court",
        name: "بيت الفناء",
        kind: "مسكن خاص · بناء جديد",
        summary: "تدير الغرف ظهرها للشارع وتنفتح على فناء ظليل واحد تتوسطه شجرة.",
        facts: [
          { label: "النوع", value: "مسكن" },
          { label: "المساحة المبنية", value: "٢٤٠ م²" },
          { label: "الطوابق", value: "طابقان" },
          { label: "الحالة", value: "مكتمل" },
        ],
        groups: [
          {
            title: "الموقع",
            note: "أين يقوم المبنى وما الذي يحيط به.",
            sheets: [
              { id: "court-site", drawing: "site", title: "الموقع العام", caption: "قطعة مسوّرة يُدخل إليها من الجهة الجنوبية." },
            ],
          },
          {
            title: "المساقط",
            note: "طابقان مرسومان بالمقياس نفسه.",
            sheets: [
              { id: "court-ground", drawing: "ground", title: "الطابق الأرضي", caption: "غرف المعيشة تحيط بالفناء من جهاته الأربع." },
              { id: "court-upper", drawing: "upper", title: "الطابق العلوي", caption: "غرف النوم تحت السقف، ووجهتها إلى الداخل." },
            ],
          },
          {
            title: "الواجهة والقطاع",
            note: "كيف يقف المبنى، وما يجري داخل جدرانه.",
            sheets: [
              { id: "court-elevation", drawing: "elevation", title: "واجهة الشارع", caption: "فتحات صغيرة إلى الخارج، وتجويف عميق عند الباب." },
              { id: "court-section", drawing: "section", title: "قطاع عرضي", caption: "يسحب الفناء الهواء الدافئ إلى أعلى." },
              { id: "court-detail", drawing: "detail", title: "حافة السقف", caption: "دروة مستوية تخفي مجرى التصريف." },
            ],
          },
        ],
      },
      {
        id: "pavilion",
        scheme: "pavilion",
        name: "جناح القراءة",
        kind: "حديقة عامة · مكتبة صغيرة",
        summary: "سقف طويل واحد على أعمدة رشيقة، وفي قلب الزجاج غرفة دائرية هادئة.",
        facts: [
          { label: "النوع", value: "مكتبة" },
          { label: "المساحة المبنية", value: "٣١٠ م²" },
          { label: "الطوابق", value: "طابق وشرفة داخلية" },
          { label: "الحالة", value: "قيد التنفيذ" },
        ],
        groups: [
          {
            title: "الموقع",
            note: "أين يقوم المبنى وما الذي يحيط به.",
            sheets: [
              { id: "pavilion-site", drawing: "site", title: "الموقع العام", caption: "بين أشجار معمّرة، ومفتوح من كل جانب." },
            ],
          },
          {
            title: "المساقط",
            note: "طابقان مرسومان بالمقياس نفسه.",
            sheets: [
              { id: "pavilion-ground", drawing: "ground", title: "الطابق الأرضي", caption: "غرفة قراءة دائرية تقسم القاعة الطويلة." },
              { id: "pavilion-upper", drawing: "upper", title: "الطابق العلوي", caption: "شرفة داخلية ومنور فوق الغرفة الدائرية." },
            ],
          },
          {
            title: "الواجهة والقطاع",
            note: "كيف يقف المبنى، وما يجري داخل جدرانه.",
            sheets: [
              { id: "pavilion-elevation", drawing: "elevation", title: "واجهة الشارع", caption: "يتراجع الزجاج خلف صف الأعمدة." },
              { id: "pavilion-section", drawing: "section", title: "قطاع عرضي", caption: "يرتفع السقف برفق نحو المنتصف." },
              { id: "pavilion-detail", drawing: "detail", title: "حافة السقف", caption: "حافة خشبية رفيعة تظلّل الزجاج." },
            ],
          },
        ],
      },
      {
        id: "workshop",
        scheme: "workshop",
        name: "ورشة المرفأ",
        kind: "ورشة مشتركة · إعادة استخدام",
        summary: "ثلاثة أروقة تحت سقف مسنّن تمنح طاولات العمل ضوءًا متساويًا طوال اليوم.",
        facts: [
          { label: "النوع", value: "ورشة" },
          { label: "المساحة المبنية", value: "٥٢٠ م²" },
          { label: "الطوابق", value: "طابقان" },
          { label: "الحالة", value: "قيد التصميم" },
        ],
        groups: [
          {
            title: "الموقع",
            note: "أين يقوم المبنى وما الذي يحيط به.",
            sheets: [
              { id: "workshop-site", drawing: "site", title: "الموقع العام", caption: "على حافة الماء، وله ساحة لاستقبال المواد." },
            ],
          },
          {
            title: "المساقط",
            note: "طابقان مرسومان بالمقياس نفسه.",
            sheets: [
              { id: "workshop-ground", drawing: "ground", title: "الطابق الأرضي", caption: "ثلاثة أروقة، لكل نوع من العمل رواق." },
              { id: "workshop-upper", drawing: "upper", title: "الطابق العلوي", caption: "طابق معلّق خفيف للرسم والتخزين." },
            ],
          },
          {
            title: "الواجهة والقطاع",
            note: "كيف يقف المبنى، وما يجري داخل جدرانه.",
            sheets: [
              { id: "workshop-elevation", drawing: "elevation", title: "واجهة الشارع", caption: "تدير المناور وجهها عن الشمس المنخفضة." },
              { id: "workshop-section", drawing: "section", title: "قطاع عرضي", caption: "زجاج مائل يدفع الضوء إلى عمق كل رواق." },
              { id: "workshop-detail", drawing: "detail", title: "حافة السقف", caption: "حيث يهبط السقف المائل على الجدار القديم." },
            ],
          },
        ],
      },
    ],
  },
}
