import { describe, expect, it } from "vitest";
import { classifyKind } from "../src/classify";

describe("classifyKind — support", () => {
  it.each([
    "ارسال كلمة المرور اولم يتم ارسال الرمز",
    "البريد الإلكتروني لم يتم التعرف علية",
    "ما قادر ادخل الحصه",
    "لا يمكنني الدخول مع انني ادخلت كل شي صحيح",
    "I cannot log in even though the password is correct",
    "I never received the verification code",
    "forgot my password and the reset email does not arrive",
  ])("%j -> support", (t) => {
    expect(classifyKind(t).kind).toBe("support");
  });

  it("topic is a loop.mjs topic", () => {
    expect(classifyKind("ما قادر ادخل الحصه").topic).toMatch(/^[a-z-]+$/);
    expect(classifyKind("ارسال كلمة المرور اولم يتم ارسال الرمز").topic).toBe("login");
  });
});

describe("classifyKind — bug / feature", () => {
  it("a real bug is a bug", () => {
    expect(classifyKind("The student list page shows an empty table after I click save").kind).toBe("bug");
    expect(classifyKind("جدول الطلاب فارغ بعد الحفظ ويظهر خطأ").kind).toBe("bug");
  });
  it("a defect on a login screen stays a bug", () => {
    expect(classifyKind("login page shows a 500 error after submit").kind).toBe("bug");
    expect(classifyKind("the login button overlaps the logo on mobile").kind).toBe("bug");
  });
  it("feature requests", () => {
    expect(classifyKind("please add an option to export the grades to excel").kind).toBe("feature");
    expect(classifyKind("اقتراح اضافة ميزة تصدير الدرجات الى اكسل").kind).toBe("feature");
  });
});
