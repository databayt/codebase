/**
 * Kind classification (support | bug | feature) from Arabic + English rules.
 * Support = the person cannot get in or has an account question: this is a desk case, not a code bug.
 * Patterns run on normalizeText() output (alef/ya/ta-marbuta folded), so they are written folded.
 */
import { normalizeText } from "./text";
import type { Category, Kind } from "./types";

const SUPPORT: RegExp[] = [
  /\b(log ?in|sign ?in|logging in|log me in|can'?t (?:get|come) in|cannot (?:get|come) in)\b/,
  /\b(forgot|reset|wrong|invalid|incorrect|lost)\b.{0,20}\b(password|pin|code)\b/,
  /\bpassword\b|\bpasscode\b|\bpin\b|\botp\b|verification code|confirmation code|did ?n'?t (?:get|receive)|not receiv/,
  /\b(account|username)\b.{0,30}\b(locked|disabled|suspended|blocked|not (?:found|recogni[sz]ed)|doesn'?t exist|created|add|access)\b/,
  /\b(can'?t|cannot|unable to)\b.{0,25}\b(enter|access|join|open|reach)\b.{0,25}\b(class|lesson|session|school|account|app)\b/,
  /\bemail\b.{0,30}\b(not (?:recogni[sz]ed|found|work)|wrong|invalid)\b/,
  /كلمه (?:ال)?(?:مرور|سر)|باسورد|(?:ال)?رقم (?:ال)?سري|(?:ال)?رمز|كود (?:ال)?(?:تحقق|دخول)/,
  /تسجيل (?:ال)?دخول|(?:^|\s)(?:ال)?دخول|ادخل|دخلت|(?:ما|لا) (?:اقدر|اقدر|استطيع|يمكنني|يمكن|اعرف|قادر|بقدر|عارف)|ما قادر|ما بقدر/,
  /(?:ال)?بريد|ايميل|(?:لم|ما) (?:يتم|تم) (?:ال)?تعرف|نسيت|حسابي|حساب(?:ي|ه)? (?:ما|لا|لم)|حساب (?:مقفل|معطل|موقوف)/,
  /(?:ال)?حصه.{0,20}(?:ما|لا|لم)|(?:ما|لا|لم).{0,25}(?:ال)?حصه|(?:ما|لا).{0,20}(?:ال)?فصل (?:ال)?افتراضي/,
];

/** A concrete product defect trumps the support words (login page showing a 500, layout broken…). */
const STRONG_BUG: RegExp[] = [
  /\b(50[0-4]|404|exception|stack ?trace|undefined|nan|crash(?:es|ed)?|white screen|blank (?:page|screen)|overflow|misalign\w*|overlap\w*|truncat\w*|cut ?off|broken (?:layout|image|link)|typeerror|network error|console)\b/,
  /مخربط|متداخل|يتداخل|مقطوع|يتقطع|شاشه بيضاء|صفحه بيضاء|ما تظهر الصور|التصميم|الخط|خطا برمجي|يعلق|هنج/,
  /\b(button|table|layout|dropdown|modal|icon|sidebar|chart)\b.{0,40}\b(wrong|broken|missing|empty|not (?:show|display|load)\w*|doesn'?t (?:show|display|load|work))\b/,
];

const BUG: RegExp[] = [
  /\b(bug|error|fail(?:s|ed|ing)?|broken|wrong|incorrect|empty|missing|slow|stuck|freez\w*|not working|doesn'?t work|does not work)\b/,
  /خطا|خطأ|مشكله|لا يعمل|لا تعمل|ما يشتغل|ما اشتغل|بطيء|بطيئ|فارغ|فارغه|ناقص|لا يظهر|ما يظهر|ما ظهر|لا تظهر|يظهر/,
];

const FEATURE: RegExp[] = [
  /\b(please add|would be (?:nice|great|good)|it would help|feature request|suggest(?:ion)?|i wish|can you add|add an? (?:option|button|feature)|support for)\b/,
  /اقترح|اقتراح|نرجو (?:ان )?(?:يتم )?(?:اضافه|توفير)|ياريت|يا ريت|اضافه (?:ميزه|خاصيه|خيار)|ممكن (?:تضيفوا|اضافه|تضيفون)|اريد ان (?:يكون|تضيفوا)/,
];

/**
 * Topics whose cases at one school usually share one cause (the class will not open for anyone), so several reports are one
 * case. A lost password is never shared: two people who cannot log in are two cases.
 */
export const SHARED_TOPICS = new Set(["live-class", "timetable", "app"]);

export const SUPPORT_TOPICS: Array<[string, RegExp]> = [
  // before login: "cannot enter the class" is about the class, and "enter" is the login word in Arabic (hogwarts#572, #574)
  ["live-class", /حصه|حصص|لايف|بث مباشر|\b(live class|lesson|meeting)\b|\b(?:enter|join)\b.{0,20}\bclass\b/],
  ["login", /دخول|كلمه السر|كلمه المرور|الرقم السري|رمز|\bpin\b|باسورد|تسجيل|كود|log ?in|sign ?in|password|otp|verification|بريد|ايميل|email/],
  ["mic-camera", /مايك|ميكرو|صوت|كاميرا|سماع|يسمع|\b(mic|microphone|camera|audio)\b/],
  ["live-class", /حصه|لايف|بث|الفصل|الدرس|اجتماع|\b(live|class|lesson|meeting)\b/],
  ["timetable", /جدول|مواد|\btimetable|schedule\b/],
  ["app", /تطبيق|apk|تحديث|اندرويد|ايفون|رابط|\b(app|android|iphone|update)\b/],
  ["accounts", /حساب|طالب|معلم|اضافه|اسم|\b(account|student|teacher)\b/],
  ["attendance-grades", /غياب|حضور|درجات|نتيجه|امتحان|اختبار|واجب|\b(attendance|grades?|exam)\b/],
  ["fees", /رسوم|دفع|فاتوره|قسط|\b(fees?|payment|invoice)\b/],
];

export interface Classification { kind: Kind; topic: string; reasons: string[] }

export function classifyKind(description: string, category: Category = "other"): Classification {
  const t = normalizeText(description);
  const support = SUPPORT.filter((re) => re.test(t)).length + (category === "auth" ? 1 : 0);
  const strongBug = STRONG_BUG.filter((re) => re.test(t)).length;
  const bug = BUG.filter((re) => re.test(t)).length;
  const feature = FEATURE.filter((re) => re.test(t)).length;

  let kind: Kind;
  const reasons: string[] = [];
  if (strongBug > 0) { kind = "bug"; reasons.push("strong-bug"); }
  else if (support > 0 && support >= bug) { kind = "support"; reasons.push(`support x${support}`); }
  else if (feature > 0 && feature >= bug) { kind = "feature"; reasons.push(`feature x${feature}`); }
  else { kind = "bug"; reasons.push(bug > 0 ? `bug x${bug}` : "default"); }

  const topic = (SUPPORT_TOPICS.find(([, re]) => re.test(t)) ?? ["other"])[0]!;
  return { kind, topic, reasons };
}
