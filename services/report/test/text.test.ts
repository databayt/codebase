import { describe, expect, it } from "vitest";
import { gibberishReason, normalizeText, scrubText, sanitizePageUrl, linkSpamReason } from "../src/text";
import { runPureFilters } from "../src/filters";
import type { Reporter } from "../src/types";

const anon: Reporter = { kind: "anonymous", role: "ANON", isTeam: false, ipHash: "x", emailVerified: false, accountAgeDays: 0 };
const user: Reporter = { ...anon, kind: "authenticated", id: "u1", role: "TEACHER" };

describe("normalizeText", () => {
  it("folds alef, ya, ta-marbuta, diacritics and Arabic digits", () => {
    expect(normalizeText("الحصّة")).toBe(normalizeText("الحصه"));
    expect(normalizeText("إلكتروني")).toBe(normalizeText("الكتروني"));
    expect(normalizeText("علية")).toBe(normalizeText("عليه"));
    expect(normalizeText("مستشفى")).toBe(normalizeText("مستشفي"));
    expect(normalizeText("١٢٣")).toBe("123");
  });
});

describe("gibberish", () => {
  it.each(["Dir agkxb hdmjav jsvs h shai jsvsv s", "Dhdhh hfjfifdh hcjfuf hfhfudgdhi hdhd"])(
    "rejects %j for anonymous and signed-in reporters",
    (text) => {
      expect(gibberishReason(text)).not.toBeNull();
      expect(runPureFilters(text, anon, false)?.code).toBe("HF7_gibberish");
      expect(runPureFilters(text, user, false)?.code).toBe("HF7_gibberish");
    },
  );

  it("rejects Arabic keyboard mash", () => {
    expect(gibberishReason("ضصثقف شسيبلا ئءؤرلا ضصثقفغعه")).not.toBeNull();
    expect(gibberishReason("ااااااااا ببببببب")).not.toBeNull();
  });

  it("rejects latin keyboard rows", () => {
    expect(gibberishReason("asdfgh qwerty zxcvbn lkjhgf")).not.toBeNull();
  });

  it("lets real Arabic and English through", () => {
    for (const t of [
      "ارسال كلمة المرور اولم يتم ارسال الرمز",
      "البريد الإلكتروني لم يتم التعرف علية",
      "ما قادر ادخل الحصه",
      "لا يمكنني الدخول مع انني ادخلت كل شي صحيح",
      "The student list page shows an empty table after I click save, strengths and months are missing",
      "The PDF export of the HTML report fails with a 500 error on the grades page",
    ]) {
      expect(gibberishReason(t), t).toBeNull();
    }
  });
});

describe("link spam", () => {
  it("flags 3+ links and mostly-link messages", () => {
    expect(linkSpamReason("see http://a.co http://b.co http://c.co for more")).not.toBeNull();
    expect(linkSpamReason("http://some.long.example.com/path/to/stuff/that/fills")).not.toBeNull();
    expect(linkSpamReason("the page https://x.org/a is broken when I press save on mobile")).toBeNull();
  });
});

describe("scrub", () => {
  it("removes emails, phones, codes and URL queries", () => {
    const out = scrubText("mail me at ali@school.com or +249 912 345 678, my pin 123456, see https://x.org/new-password?token=abc123 now");
    expect(out).not.toMatch(/ali@school/);
    expect(out).not.toMatch(/912/);
    expect(out).not.toMatch(/123456/);
    expect(out).not.toMatch(/abc123/);
    expect(out).toContain("[email]");
  });
  it("keeps origin and path only for page urls", () => {
    expect(sanitizePageUrl("https://a.balqalam.com/ar/x?token=1#frag")).toBe("https://a.balqalam.com/ar/x");
    expect(sanitizePageUrl("javascript:alert(1)")).toBe("");
  });
});
