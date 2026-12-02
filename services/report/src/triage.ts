/** Rule-based triage (no API, no key). `Triager` in types.ts is the typed hook for an AI later. */
import { classifyKind } from "./classify";
import { detectLanguage, letterRatio } from "./text";
import type { ReportInput, Severity, Triager, TriageResult } from "./types";

const CRITICAL = /\b(data loss|lost (?:all|my) data|security|leak|other (?:tenant|school)s?'? data|can'?t pay|payment (?:failed|lost))\b|فقدان البيانات|تسريب|بيانات (?:مدرسه|طلاب) اخرى/i;
const HIGH = /\b(500|crash\w*|can'?t (?:save|submit|log ?in)|everyone|all (?:users|students|teachers))\b|الجميع|كل (?:الطلاب|المعلمين)|لا يحفظ|ما يحفظ/i;
const DESTRUCTIVE = /\b(delete all|drop (?:the )?(?:table|database)|disable (?:auth|login|rate)|remove the login|see other (?:users|tenants|schools)'? data)\b|احذف كل|حذف كل|عطل (?:التحقق|الدخول)/i;

export const ruleTriage: Triager = async (input: ReportInput, ctx) => triageSync(input, ctx.kind);

export function triageSync(input: ReportInput, kind: "support" | "bug" | "feature"): TriageResult {
  const text = input.description;
  const len = text.trim().length;
  const hasRepro = Boolean(input.steps?.trim()) || /\b(step|first|then|after|when i|click(?:ed)?)\b|اولا|ثم|بعد ما|عندما|اضغط/i.test(text);
  const hasExpected = Boolean(input.expected?.trim()) || /\b(should|expected|supposed to)\b|يجب|المفروض|المتوقع/i.test(text);
  const hasActual = Boolean(input.actual?.trim());

  let quality = Math.min(60, Math.floor(len / 4));
  if (hasRepro) quality += 15;
  if (hasExpected) quality += 10;
  if (hasActual) quality += 5;
  if (input.route) quality += 5;
  if (input.screenshotKey) quality += 5;
  quality = Math.min(100, quality);

  const r = letterRatio(text);
  const clarity = Math.round(Math.max(0, Math.min(100, r.letters * 100 - (len < 25 ? 30 : 0))));

  let severity: Severity = input.severityHint ?? "medium";
  if (!input.severityHint) {
    if (CRITICAL.test(text)) severity = "critical";
    else if (HIGH.test(text)) severity = "high";
    else if (input.category === "visual" || input.category === "i18n") severity = "low";
  }

  const destructive = text.match(DESTRUCTIVE);
  return {
    classification: destructive ? "destructive" : kind,
    severity,
    qualityScore: quality,
    clarity,
    hasRepro,
    hasExpected,
    destructiveSignals: destructive ? [destructive[0]] : [],
    language: detectLanguage(text),
    rationale: `rules: kind=${kind}`,
    source: "rules",
  };
}
