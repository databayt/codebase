/**
 * Pure scoring — ported from kun/hogwarts (same weights and thresholds).
 *   score = clamp(R + Q + C + A + P, 0, 100)
 *   R 0..30 reputation · Q 0..25 content · C 0..10 context · A 0..35 triage · P -10..+10 pattern
 * Buckets: <30 silent-reject · 30-54 low-confidence · 55-74 needs-human · >=75 verified-report.
 * Overrides: destructive -> needs-human; feature -> at most needs-human, at least low-confidence;
 *   question -> at most low-confidence; spam x0.2; team never below needs-human; critical hint & >=60 -> verified.
 * The bucket is the old answer, kept for readers of the labels and the score block. Nothing is decided by it any more: the judge
 *   reads kind, proof and priority (priority.ts). A low score hides only an anonymous report; a signed-in person is always filed.
 * Support (a person who cannot get in) is never silently dropped by score and never auto-fix: needs-human.
 */
import type { Bucket, Kind, ReportInput, Reporter, ScoringBreakdown, ScoringResult, TriageResult } from "./types";

export const THRESHOLDS = { verified: 75, needsHuman: 55, lowConfidence: 30 } as const;

const ROLE_BASE: Record<string, number> = {
  DEVELOPER: 22, ADMIN: 22, TEACHER: 16, STAFF: 16, ACCOUNTANT: 16,
  HOST: 14, GUEST: 10, STUDENT: 10, GUARDIAN: 10, USER: 8,
};

export interface ScoreContext {
  reporter: Reporter;
  triage: TriageResult | null;
  /** Distinct reporters already on the same issue/page within 7d. */
  corroborationCount: number;
  /** spam/feature/question reports from this ip in 24h. */
  ipDailyNoise: number;
  hostIsProd: boolean;
  kind?: Kind;
  /** The app takes short reports from signed-out people (AppConfig.shortReports). */
  shortReports?: boolean;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function bucketFor(score: number): Bucket {
  if (score >= THRESHOLDS.verified) return "verified-report";
  if (score >= THRESHOLDS.needsHuman) return "needs-human";
  if (score >= THRESHOLDS.lowConfidence) return "low-confidence";
  return "silent-reject";
}

export function computeScore(input: ReportInput, ctx: ScoreContext): ScoringResult {
  const R = reputationScore(ctx.reporter);
  const Q = contentQualityScore(input, ctx.hostIsProd);
  const C = contextScore(input, ctx.hostIsProd);
  const A = ctx.triage ? aiScore(ctx.triage) : 0;
  const P = ctx.triage ? patternScore(ctx) : 0;

  let total = R + Q + C + A + P;
  if (ctx.triage?.classification === "spam") total *= 0.2;
  total = clamp(Math.round(total), 0, 100);

  const breakdown: ScoringBreakdown = { R, Q, C, A, P };
  let bucket = bucketFor(total);

  const cls = ctx.triage?.classification;
  if (cls === "destructive") bucket = "needs-human";
  else if (cls === "feature") {
    if (bucket === "verified-report") bucket = "needs-human";
    if (bucket === "silent-reject") bucket = "low-confidence";
  } else if (cls === "question") {
    if (bucket === "verified-report" || bucket === "needs-human") bucket = "low-confidence";
  }

  if (ctx.triage === null) {
    if (bucket === "verified-report") bucket = "needs-human";
    if (bucket === "silent-reject") bucket = "needs-human";
  }

  if (ctx.reporter.isTeam && (bucket === "silent-reject" || bucket === "low-confidence")) bucket = "needs-human";

  if (input.severityHint === "critical" && total >= 60 && cls !== "destructive" && cls !== "feature" && cls !== "spam") {
    bucket = "verified-report";
  }

  if (bucket === "silent-reject" && (ctx.reporter.kind === "authenticated" || ctx.shortReports) && cls !== "spam") bucket = "low-confidence";
  if (ctx.kind === "support") bucket = "needs-human";

  return { score: total, breakdown, bucket };
}

function reputationScore(r: Reporter): number {
  if (r.kind === "anonymous") return 4;
  if (r.isTeam) return 30;
  const base = ROLE_BASE[r.role.toUpperCase()] ?? ROLE_BASE.USER!;
  let bonus = 0;
  if (r.accountAgeDays >= 90) bonus += 3;
  else if (r.accountAgeDays >= 14) bonus += 1;
  if (!r.emailVerified) bonus -= 2;
  if ((r.priorAccepted ?? 0) >= 3 && (r.priorRejected ?? 0) === 0) bonus += 5;
  else if ((r.priorRejected ?? 0) >= 3 && (r.priorAccepted ?? 0) <= 1) bonus -= 10;
  return clamp(base + bonus, 0, 30);
}

function contentQualityScore(input: ReportInput, hostIsProd: boolean): number {
  const len = input.description.trim().length;
  const lenScore = clamp(Math.floor((len - 30) / 10), 0, 8);
  let structure = 0;
  if (input.steps?.trim()) structure += 2;
  if (input.expected?.trim()) structure += 2;
  if (input.actual?.trim()) structure += 2;
  const category = input.category === "other" ? 0 : 3;
  const url = hostIsProd ? 5 : 2;
  const shot = input.screenshotKey ? 3 : 0;
  return clamp(lenScore + structure + category + url + shot, 0, 25);
}

function contextScore(input: ReportInput, hostIsProd: boolean): number {
  let s = 0;
  if (input.viewport && /^\d{2,5}x\d{2,5}$/.test(input.viewport)) {
    const [w, h] = input.viewport.split("x").map(Number) as [number, number];
    if (w >= 320 && w <= 7680 && h >= 240 && h <= 4320) s += 3;
  }
  if (input.dir) {
    const isArabic = /\p{Script=Arabic}/u.test(input.description);
    if ((isArabic && input.dir === "rtl") || (!isArabic && input.dir === "ltr")) s += 2;
  }
  if (input.userAgent && /(Chrome|Firefox|Safari|Edge|OPR|Opera|Vivaldi|okhttp|Dart|hogwarts|balqalam|CFNetwork)\/?\d*/i.test(input.userAgent)) s += 2;
  if (hostIsProd) s += 3;
  return clamp(s, 0, 10);
}

function aiScore(t: TriageResult): number {
  const raw = t.qualityScore * 0.2 + t.clarity * 0.1 + (t.hasRepro ? 3 : 0) + (t.hasExpected ? 2 : 0);
  return clamp(Math.round(raw), 0, 35);
}

function patternScore(ctx: ScoreContext): number {
  let p = 0;
  if (ctx.triage?.classification === "bug" && ctx.corroborationCount >= 2) p += 10;
  if (ctx.ipDailyNoise >= 5) p -= 10;
  return clamp(p, -10, 10);
}
