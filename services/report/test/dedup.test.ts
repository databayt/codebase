/** Ported from kun: similarity compares description to description, not to the whole issue body. */
import { describe, expect, it } from "vitest";
import { descriptionOf, findDuplicate, jaccardSimilarity, similarity, trigramSimilarity } from "../src/dedup";

const description = "in the student drop down list not all the students appears";

const realBody = [
  description, "", "---", "",
  "- **Page**: `https://demo.databayt.org/en/students/enroll`",
  "- **Reporter**: ADMIN (id:cmrkybll…)",
  "- **Time**: 2026-07-15T15:07:45.085Z",
  "- **Category**: other",
  "- **Device**: viewport 1366x633 · ltr",
  "",
  "<!-- score-block", JSON.stringify({ score: 40, bucket: "low-confidence", scores: { R: 23, Q: 7, C: 10, A: 0, P: 0 } }, null, 2), "-->",
].join("\n");

describe("descriptionOf", () => {
  it("returns the reporter's words above the first rule", () => {
    expect(descriptionOf({ title: "x", body: realBody })).toBe(description);
  });
  it("falls back to the title for bodies this service did not write", () => {
    expect(descriptionOf({ title: "Manual issue", body: "" })).toBe("Manual issue");
    expect(descriptionOf({ title: "Manual issue", body: "\n---\nonly a footer" })).toBe("Manual issue");
  });
});

describe("jaccardSimilarity", () => {
  it("whole-body comparison would NOT have matched", () => {
    expect(jaccardSimilarity(description, realBody)).toBeLessThan(0.8);
  });
  it("extracted description matches verbatim", () => {
    expect(jaccardSimilarity(description, descriptionOf({ title: "x", body: realBody }))).toBe(1);
  });
  it("a lightly edited re-submission still clears the threshold", () => {
    expect(jaccardSimilarity("in the student drop down list not all the students appears today", description)).toBeGreaterThanOrEqual(0.8);
  });
  it("a different report on the same page does not", () => {
    expect(jaccardSimilarity("the enroll button stays disabled after picking a grade", description)).toBeLessThan(0.8);
  });
});

describe("Arabic normalisation in similarity", () => {
  it("spelling variants (ة/ه, أ/ا, ى/ي, diacritics) still match", () => {
    const a = "ما قادر ادخل الحصة بعد تسجيل الدخول";
    const b = "ما قادر أدخل الحصه بعد تسجيل الدخول";
    expect(trigramSimilarity(a, b)).toBe(1);
    expect(similarity(a, b)).toBe(1);
  });
  it("unrelated Arabic reports do not match", () => {
    expect(similarity("جدول الطلاب فارغ بعد الحفظ", "لم يصلني رمز التحقق على البريد")).toBeLessThan(0.5);
  });
});

describe("findDuplicate", () => {
  const cands = [
    { ref: "rp1", issueNumber: 7, description, route: "/en/students/enroll", status: "open" },
    { ref: "rp2", issueNumber: null, description, route: null, status: "pending" },
  ];
  it("matches an already-filed report, ignores unfiled ones", () => {
    expect(findDuplicate(description, "/en/students/enroll", cands)?.match.ref).toBe("rp1");
    expect(findDuplicate(description, "/en/students/enroll", [cands[1]!])).toBeNull();
  });
  it("a different route needs near-verbatim text", () => {
    expect(findDuplicate(description + " today", "/ar/other", cands)).toBeNull();
    expect(findDuplicate(description, "/ar/other", cands)?.match.ref).toBe("rp1");
  });
});
