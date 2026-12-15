/** Ported from kun/src/lib/report/__tests__/score.test.ts (scoring, team lane, buckets, per-kind floors). */
import { describe, expect, it } from "vitest";
import { runPureFilters } from "../src/filters";
import { LIMITS, limitsFor } from "../src/limits";
import { labelsFor } from "../src/labels";
import { reportBodySchema, toInput } from "../src/schema";
import { bucketFor, computeScore, THRESHOLDS } from "../src/score";
import { uniqueMeaningfulTokens, letterRatio } from "../src/text";
import type { Reporter, TriageResult } from "../src/types";

const base: Omit<Reporter, "kind" | "role"> = { ipHash: "h", emailVerified: true, accountAgeDays: 365, isTeam: false };
const admin: Reporter = { ...base, kind: "authenticated", id: "u1", role: "ADMIN", priorAccepted: 5, priorRejected: 0 };
const team: Reporter = { ...base, kind: "authenticated", id: "u2", role: "ADMIN", accountAgeDays: 30, isTeam: true };
const guest: Reporter = { ...base, kind: "authenticated", id: "u3", role: "GUEST", emailVerified: false, accountAgeDays: 1 };
const anon: Reporter = { ...base, kind: "anonymous", role: "ANON", emailVerified: false, accountAgeDays: 0 };

const good: TriageResult = {
  classification: "bug", severity: "high", qualityScore: 80, clarity: 75, hasRepro: true, hasExpected: true,
  destructiveSignals: [], language: "en", rationale: "Clear repro", source: "rules",
};
const spam: TriageResult = { ...good, classification: "spam", qualityScore: 10, clarity: 15, hasRepro: false, hasExpected: false };
const destructive: TriageResult = { ...good, classification: "destructive", destructiveSignals: ["delete all"] };
const feature: TriageResult = { ...good, classification: "feature" };

const parse = (o: object) => toInput(reportBodySchema.parse(o));
const baseInput = {
  description: "The price step in the onboarding wizard does not advance to the next page when I click Continue. I see a console error about a missing handler.",
  pageUrl: "https://ed.databayt.org/ar/onboarding/abc/price?token=zzz",
  category: "broken",
  steps: "1. Open price step 2. Click Continue 3. Nothing happens",
  expected: "Should advance to the next step",
  actual: "Stays on price step with no feedback",
  severityHint: "high",
  viewport: "1440x900",
  dir: "ltr",
  userAgent: "Mozilla/5.0 Chrome/120.0",
};
const input = parse(baseInput);
const c = (reporter: Reporter, triage: TriageResult | null, extra: Partial<Parameters<typeof computeScore>[1]> = {}) =>
  computeScore(input, { reporter, triage, corroborationCount: 0, ipDailyNoise: 0, hostIsProd: true, ...extra });

describe("limits", () => {
  it("signed-in floor is lower than anonymous on both axes; support is the lowest", () => {
    expect(LIMITS.authenticated.minChars).toBeLessThan(LIMITS.anonymous.minChars);
    expect(LIMITS.authenticated.minTokens).toBeLessThan(LIMITS.anonymous.minTokens);
    expect(limitsFor("anonymous", true).minChars).toBeLessThanOrEqual(LIMITS.authenticated.minChars);
    expect(LIMITS.schemaMinChars).toBe(Math.min(LIMITS.anonymous.minChars, LIMITS.authenticated.minChars, LIMITS.support.minChars));
  });
});

describe("schema", () => {
  it("rejects under the schema floor, accepts short signed-in text", () => {
    expect(reportBodySchema.safeParse({ description: "short" }).success).toBe(false);
    expect(reportBodySchema.safeParse({ description: "قائمة الطلاب فارغة" }).success).toBe(true);
  });
  it("a malformed optional field never loses the report", () => {
    const r = reportBodySchema.parse({ description: "a perfectly fine description here", viewport: "wide", dir: "sideways", severityHint: "meh", category: "nope", consoleErrors: "x" });
    expect(r.viewport).toBeUndefined();
    expect(r.category).toBe("other");
    expect(r.consoleErrors).toEqual([]);
  });
  it("caps console errors, strips the query string from the page url", () => {
    const r = parse({ description: "a perfectly fine description here", pageUrl: "https://a.b/c?token=1", consoleErrors: Array.from({ length: 50 }, () => "x".repeat(900)) });
    expect(r.consoleErrors).toHaveLength(LIMITS.consoleErrors.max);
    expect(r.consoleErrors[0]).toHaveLength(LIMITS.consoleErrors.maxChars);
    expect(r.pageUrl).toBe("https://a.b/c");
    expect(r.route).toBe("/c");
  });
});

describe("pure filters", () => {
  it("HF1: anonymous under 30 chars is rejected, a signed-in two-word report passes", () => {
    expect(runPureFilters("this is too short ok", anon, false)?.code).toBe("HF1_too_short");
    expect(runPureFilters("this is too short ok", admin, false)).toBeNull();
    expect(runPureFilters("no subjects", admin, false)).toBeNull(); // hogwarts#121
    expect(runPureFilters("hide job", admin, false)).toBeNull(); // hogwarts#242
    expect(runPureFilters("test", admin, false)?.code).toBe("HF1_too_short");
    expect(runPureFilters("test test", admin, false)?.code).toBe("HF6_few_tokens");
  });
  it("HF1: support text clears the support floor even anonymous", () => {
    expect(runPureFilters("ما قادر ادخل الحصه", anon, true)).toBeNull();
    expect(runPureFilters("ما قادر ادخل الحصه", anon, false)?.code).toBe("HF1_too_short");
  });
  it("HF2: too long", () => {
    expect(runPureFilters("word ".repeat(500), admin, false)?.code).toBe("HF2_too_long");
  });
  it("HF6: few unique tokens", () => {
    expect(runPureFilters("asdf asdf asdf asdf asdf asdf asdf", anon, false)?.code).toMatch(/HF6|HF7/);
  });
  it("HF7: symbols", () => {
    expect(runPureFilters("!!!!!!!!!!!!!!!! ???????? ######## @@@@@@@@ %%%%", anon, false)?.code).toMatch(/HF6|HF7/);
  });
  it("hosts are NOT a filter", () => {
    expect(runPureFilters("The price step does not advance when I click Continue", admin, false)).toBeNull();
  });
});

describe("computeScore", () => {
  it("admin + good content + good triage + prod host -> verified-report", () => {
    const r = c(admin, good);
    expect(r.bucket).toBe("verified-report");
    expect(r.score).toBeGreaterThanOrEqual(THRESHOLDS.verified);
  });
  it("anonymous caps below verified (low R)", () => {
    expect(c(anon, good).bucket).not.toBe("verified-report");
  });
  it("destructive -> needs-human", () => expect(c(admin, destructive).bucket).toBe("needs-human"));
  it("feature -> demoted from verified", () => expect(c(admin, feature).bucket).not.toBe("verified-report"));
  it("spam -> discounted", () => expect(["silent-reject", "low-confidence"]).toContain(c(anon, spam).bucket));
  it("no triage caps verified at needs-human", () => expect(c(admin, null).bucket).not.toBe("verified-report"));
  it("corroboration bonus boosts bug scores", () => {
    expect(c(guest, good, { corroborationCount: 3 }).score).toBeGreaterThan(c(guest, good).score);
  });
  it("coordinated-noise penalty", () => {
    expect(c(anon, good, { ipDailyNoise: 5 }).score).toBeLessThan(c(anon, good).score);
  });
  it("critical hint with score >= 60 promotes to verified", () => {
    const r = computeScore({ ...input, severityHint: "critical" }, {
      reporter: { ...guest, accountAgeDays: 100 }, triage: { ...good, severity: "critical" }, corroborationCount: 0, ipDailyNoise: 0, hostIsProd: true,
    });
    expect(r.bucket).toBe("verified-report");
  });
  it("support is never auto-fix and never silently dropped by score", () => {
    const sup = parse({ description: "ما قادر ادخل الحصه" });
    const r = computeScore(sup, { reporter: anon, triage: null, corroborationCount: 0, ipDailyNoise: 0, hostIsProd: false, kind: "support" });
    expect(r.bucket).toBe("needs-human");
    const r2 = computeScore(input, { reporter: admin, triage: good, corroborationCount: 0, ipDailyNoise: 0, hostIsProd: true, kind: "support" });
    expect(r2.bucket).toBe("needs-human");
  });
});

describe("team lane", () => {
  const short = parse({
    description: "in the student drop down list not all the students appears",
    pageUrl: "https://demo.balqalam.com/en/students/enroll", category: "other", viewport: "1366x633", dir: "ltr",
    userAgent: "Mozilla/5.0 Chrome/150.0.0.0 Safari/537.36",
  });
  const sc = (reporter: Reporter, triage: TriageResult | null) =>
    computeScore(short, { reporter, triage, corroborationCount: 0, ipDailyNoise: 0, hostIsProd: true });

  it("the same report as a non-team ADMIN is low-confidence without triage", () => {
    expect(sc({ ...admin, accountAgeDays: 30, priorAccepted: 0 }, null).bucket).toBe("low-confidence");
  });
  it("a team reporter never sinks below needs-human and carries the team label", () => {
    const r = sc(team, null);
    expect(r.bucket).toBe("needs-human");
    expect(r.breakdown.R).toBe(30);
    const labels = labelsFor({ kind: "bug", app: "hogwarts", bucket: "needs-human", isTeam: true });
    expect(labels).toContain("team");
    expect(labels).toContain("needs-human");
    expect(labels).not.toContain("low-confidence");
  });
  it("team + confirmed bug with repro reaches verified-report", () => {
    expect(c(team, good).bucket).toBe("verified-report");
  });
  it("team is a floor, not a free pass: no triage means no auto-fix", () => {
    expect(c(team, null).bucket).toBe("needs-human");
  });
});

describe("bucketFor", () => {
  it("respects strict thresholds", () => {
    expect([29, 30, 54, 55, 74, 75, 100].map(bucketFor)).toEqual([
      "silent-reject", "low-confidence", "low-confidence", "needs-human", "needs-human", "verified-report", "verified-report",
    ]);
  });
});

describe("text helpers", () => {
  it("uniqueMeaningfulTokens", () => {
    expect(uniqueMeaningfulTokens("the the THE the The the")).toBe(1);
    expect(uniqueMeaningfulTokens("قائمة الطلاب فارغة تماما")).toBeGreaterThanOrEqual(4);
  });
  it("letterRatio", () => {
    expect(letterRatio("abcd").letters).toBe(1);
    expect(letterRatio("1234").letters).toBe(0);
  });
});
