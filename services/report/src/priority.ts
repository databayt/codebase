/**
 * How urgent a report is. It never says whether the report is believed: proof does that (failure.ts), and the judge decides.
 * The reporter's role moves the order by one small step, nothing more.
 */
import type { Proof } from "./failure";
import { normalizeText } from "./text";
import type { Category, Kind, Severity } from "./types";

export type Impact = "blocked" | "wrong-data" | "visual" | "other";
export type Priority = "P0" | "P1" | "P2" | "P3";

const BLOCKED = /\b(can'?t|cannot|can not|unable to|not able to|no (?:delete |clear )?option|doesn'?t (?:open|work|save|submit)|not (?:working|functioning|accessible)|gives? error|crash\w*|something went wrong)\b|(?:ما|لا|لم) (?:اقدر|استطيع|استطع|اتمكن|يمكنني|اعرف|قادر|بقدر)|ما قادر|لا يعمل|لا تعمل|لا ينتقل|ما يشتغل|لا يحفظ|ما يحفظ/;
const WRONG_DATA = /\b(wrong|incorrect|missing|empty|not (?:visible|show\w*|saved|appear\w*|update\w*|refresh\w*)|does ?n'?t (?:show|appear|refresh|update)|no \w+ (?:found|available)|disappear\w*)\b|لا يظهر|ما يظهر|لا تظهر|ما تظهر|لم يظهر|فارغ|ناقص|خطا في/;
const VISUAL = /\b(align\w*|overlap\w*|overflow\w*|padding|margin|colou?r|font|style|layout|responsive|translat\w*|int\w*ationali[sz]\w*|rtl|center|z-?index|breadcrumb)\b|ريسبونس|ترجمه|محاذاه|مقطوع/;

export function impactOf(description: string, category: Category, kind: Kind, severity?: Severity): Impact {
  if (kind === "support" || category === "broken" || category === "auth" || severity === "critical") return "blocked";
  if (category === "data") return "wrong-data";
  if (category === "visual" || category === "i18n") return "visual";
  const t = normalizeText(description);
  if (BLOCKED.test(t)) return "blocked";
  if (WRONG_DATA.test(t)) return "wrong-data";
  return VISUAL.test(t) ? "visual" : "other";
}

/** Starting weights (2026-12-15). Change them from the replay, not from one report. */
export const WEIGHTS = {
  impact: { blocked: 40, "wrong-data": 30, other: 20, visual: 10 } satisfies Record<Impact, number>,
  perReporter: 10, reportersMax: 30, school: 15, staff: 10, evidence: 5, proof: 10,
};
const STAFF = new Set(["DEVELOPER", "ADMIN", "TEACHER", "STAFF", "ACCOUNTANT"]);

export interface PriorityFacts {
  kind: Kind;
  impact: Impact;
  proof: Proof;
  severity?: Severity;
  /** Other people who reported the same problem. */
  others: number;
  /** A school that pays, not the demo or a local page. */
  realSchool: boolean;
  role: string;
  hasEvidence: boolean;
}

export function priorityOf(f: PriorityFacts): { points: number; priority: Priority } {
  const w = WEIGHTS;
  const points = w.impact[f.impact]
    + Math.min(w.reportersMax, f.others * w.perReporter)
    + (f.realSchool ? w.school : 0)
    + (STAFF.has(f.role.toUpperCase()) ? w.staff : 0)
    + (f.hasEvidence ? w.evidence : 0)
    + (f.proof === "none" ? 0 : w.proof);
  let priority: Priority = points >= 85 ? "P0" : points >= 60 ? "P1" : points >= 35 ? "P2" : "P3";
  if (f.kind === "feature") priority = "P3";
  else if (f.severity === "critical" && priority !== "P0") priority = "P1"; // lost data or another school's data waits for nobody
  return { points, priority };
}
