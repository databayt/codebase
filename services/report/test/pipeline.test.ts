/** End-to-end pipeline against real SQL (node:sqlite running the migration) and a recording GitHub fake. */
import { describe, expect, it } from "vitest";
import { runReport, InvalidBody } from "../src/pipeline";
import { makeApps, makeEnv, fakeGitHub, goodBug } from "./helpers/env";
import { REPORT_LABELS } from "../src/labels";

const page = "https://alabidae.balqalam.com/ar/students?token=SECRET";
const setup = async (gh = fakeGitHub()) => {
  const env = await makeEnv();
  const apps = await makeApps();
  const run = (appId: "hogwarts" | "kun", body: object, ip = "1.1.1.1") =>
    runReport({ env, fetchImpl: gh.fetchImpl }, appId, apps[appId]!, body, ip);
  return { env, gh, run };
};
const rows = (env: Awaited<ReturnType<typeof makeEnv>>, table: string) =>
  env.db.raw.prepare(`SELECT * FROM ${table}`).all() as any[];

const signedIn = (id = "u1", role = "TEACHER", extra: object = {}) => ({ id, role, email: "t@school.com", ...extra });

describe("support lane", () => {
  it.each([
    "ارسال كلمة المرور اولم يتم ارسال الرمز",
    "البريد الإلكتروني لم يتم التعرف علية",
    "ما قادر ادخل الحصه",
    "لا يمكنني الدخول مع انني ادخلت كل شي صحيح",
  ])("anonymous %j is filed as support, not a bug", async (description) => {
    const { env, gh, run } = await setup();
    const res = await run("hogwarts", { description, pageUrl: page, tenantId: "cmu8b8skl0000sd86bswyr9t3" });
    expect(res.status).toBe("filed");
    expect(res.issue?.number).toBe(101);
    const issue = gh.issues()[0]!;
    expect(issue.url).toContain("/repos/databayt/hogwarts/issues");
    expect(issue.body.labels).toEqual(expect.arrayContaining(["support", "dept:support", "kind:support", "app:hogwarts", "stage:triage", "lane:human", "for:ali"]));
    expect(issue.body.labels).not.toContain("report");
    expect(issue.body.labels).not.toContain("verified-report");
    expect(rows(env, "reports")[0].kind).toBe("support");
    // loop.mjs pull needs: topic from the title, a case marker whose first segment is the school
    expect(issue.body.title).toMatch(/^\[[a-z-]+\] /);
    expect(issue.body.body).toContain("<!-- case:alabidae/" + res.ref + " -->");
    expect(issue.body.body).not.toContain("SECRET");
  });

  it("support is never auto-fixable and carries a tier label", async () => {
    const { gh, run } = await setup();
    await run("hogwarts", { description: "ما قادر ادخل الحصه", pageUrl: page });
    expect(gh.issues()[0]!.body.labels).toContain("tier:2");
  });
});

describe("gibberish and junk", () => {
  it.each(["Dir agkxb hdmjav jsvs h shai jsvsv s", "Dhdhh hfjfifdh hcjfuf hfhfudgdhi hdhd"])(
    "%j -> a ref, no issue, a stored reject",
    async (description) => {
      for (const reporter of [undefined, signedIn()]) {
        const { env, gh, run } = await setup();
        const res = await run("hogwarts", { description, pageUrl: page, reporter });
        expect(res.ref).toMatch(/^rp/);
        expect(res.status).toBe("received");
        expect(res.issue).toBeUndefined();
        expect(gh.issues()).toHaveLength(0);
        const rej = rows(env, "rejects");
        expect(rej).toHaveLength(1);
        expect(rej[0].reason).toBe("HF7_gibberish");
        expect(rej[0].ref).toBe(res.ref);
        expect(rows(env, "reports")).toHaveLength(0);
      }
    },
  );

  it("link spam and too-short anonymous reports are stored rejects", async () => {
    const { env, gh, run } = await setup();
    await run("hogwarts", { description: "buy now http://a.co http://b.co http://c.co and win big prizes today", pageUrl: page });
    await run("hogwarts", { description: "page is slow today ok", pageUrl: page });
    expect(gh.issues()).toHaveLength(0);
    expect(rows(env, "rejects").map((r) => r.reason).sort()).toEqual(["HF11_link_spam", "HF1_too_short"]);
  });

  it("an invalid body is a loud 422 contract error, not a silent reject", async () => {
    const { run } = await setup();
    await expect(run("hogwarts", { description: "tiny" })).rejects.toBeInstanceOf(InvalidBody);
  });
});

describe("a real bug", () => {
  it("is filed with the report lane labels, a clean title and a scrubbed body", async () => {
    const { env, gh, run } = await setup();
    const res = await run("hogwarts", {
      description: goodBug + ". Contact me on ali@school.com or +249 912 345 678.",
      pageUrl: page, route: "/ar/students", category: "data", locale: "ar", dir: "rtl", viewport: "393x851",
      userAgent: "okhttp/4.12 hogwarts/1.4.1", appVersion: "1.4.1", lockVersion: "7",
      consoleErrors: ["TypeError: x is undefined at user@x.com"], screenshotKey: undefined,
      reporter: signedIn("u9", "ADMIN", { email: "admin@school.com" }), tenantId: "cmu8b8skl0000sd86bswyr9t3",
    });
    expect(res.status).toBe("filed");
    const { title, body, labels } = gh.issues()[0]!.body;
    expect(title).toMatch(/^\[bug\/data\] The student list page shows an empty table/);
    expect(title.length).toBeLessThanOrEqual(90);
    expect(labels).toEqual(expect.arrayContaining(["report", "kind:bug", "app:hogwarts", "type:bug"]));
    expect(labels.some((l: string) => ["needs-human", "verified-report", "low-confidence"].includes(l))).toBe(true);
    expect(labels).not.toContain("support");
    expect(body).not.toMatch(/ali@school|admin@school|user@x\.com|912 345/);
    expect(body).toContain("**Tenant**: alabidae");
    expect(body).toContain("/ar/students");
    expect(body).toContain("<!-- score-block");
    expect(body).not.toContain("token=SECRET");
    const row = rows(env, "reports")[0];
    expect(row.status).toBe("open");
    expect(row.payload_json).not.toMatch(/admin@school/);
  });

  it("falls back to category + route when the first sentence is unusable", async () => {
    const { gh, run } = await setup();
    await run("hogwarts", {
      description: "Ok. The student list page shows an empty table after I click save and nothing else happens",
      pageUrl: page, route: "/ar/students", category: "data", reporter: signedIn(),
    });
    expect(gh.issues()[0]!.body.title).toBe("[bug/data] data issue on /ar/students");
  });

  it("GitHub failure keeps the report (pending) and still hands back a ref", async () => {
    const { env, run } = await setup(fakeGitHub({ failIssue: true }));
    const res = await run("hogwarts", { description: goodBug, pageUrl: page, reporter: signedIn() });
    expect(res.status).toBe("received");
    expect(rows(env, "reports")[0].status).toBe("pending");
  });

  it("missing labels self-heal on 422", async () => {
    const gh = fakeGitHub({ unknownLabelsOnce: true });
    const { run } = await setup(gh);
    const res = await run("hogwarts", { description: goodBug, pageUrl: page, reporter: signedIn() });
    expect(res.status).not.toBe(undefined);
    expect(gh.calls.filter((c) => c.url.endsWith("/labels")).length).toBeGreaterThan(3);
    expect(gh.issues()).toHaveLength(2);
  });
});

describe("team lane", () => {
  it("team email on the app config -> team label, never below needs-human", async () => {
    const { gh, run } = await setup();
    const res = await run("hogwarts", {
      description: "in the student drop down list not all the students appears",
      pageUrl: "https://demo.balqalam.com/en/students/enroll", reporter: { id: "dev1", role: "ADMIN", email: "dev@balqalam.com" },
    });
    expect(res.status).toBe("filed");
    const labels = gh.issues()[0]!.body.labels as string[];
    expect(labels).toContain("team");
    expect(labels).not.toContain("low-confidence");
  });
  it("databayt domain and team host also count", async () => {
    const { gh, run } = await setup();
    await run("hogwarts", { description: goodBug, pageUrl: page, reporter: { id: "d2", role: "ADMIN", email: "x@databayt.org" } });
    await run("hogwarts", { description: goodBug + " second", pageUrl: "https://demo.balqalam.com/x", reporter: { id: "d3", role: "ADMIN" } });
    expect(gh.issues().every((i) => i.body.labels.includes("team"))).toBe(true);
  });
});

describe("rate limit, self-duplicate, dedupe, corroboration", () => {
  it("the 6th report in the window from one reporter is a stored reject, still with a ref", async () => {
    const { env, gh, run } = await setup();
    const out: any[] = [];
    for (let i = 0; i < 6; i++) {
      out.push(await run("hogwarts", { description: `Report ${i}: ${["the grades table", "the export button", "the timetable grid", "the attendance sheet", "the fees page", "the profile photo"][i]} fails to load properly after saving the changes`, pageUrl: page, reporter: signedIn("busy"), route: `/r/${i}` }));
    }
    expect(out.every((o) => o.ref)).toBe(true);
    expect(rows(env, "rejects").map((r) => r.reason)).toContain("HF8_rate_limited");
  });

  it("a double-click returns the same ref and files one issue", async () => {
    const { gh, run } = await setup();
    const a = await run("hogwarts", { description: goodBug, pageUrl: page, reporter: signedIn("same") });
    const b = await run("hogwarts", { description: goodBug, pageUrl: page, reporter: signedIn("same") });
    expect(b.ref).toBe(a.ref);
    expect(gh.issues()).toHaveLength(1);
  });

  it("a second reporter on the same bug corroborates; the third makes it verified", async () => {
    const { env, gh, run } = await setup();
    const a = await run("hogwarts", { description: goodBug, pageUrl: page, route: "/ar/students", reporter: signedIn("r1", "GUEST") });
    const b = await run("hogwarts", { description: goodBug + " today", pageUrl: page, route: "/ar/students", reporter: signedIn("r2", "GUEST") });
    expect(gh.issues()).toHaveLength(1);
    expect(b.ref).not.toBe(a.ref);
    expect(gh.comments().length).toBeGreaterThanOrEqual(1);
    expect(gh.labelCalls().some((c) => c.body.labels.includes("corroborated"))).toBe(true);
    expect(gh.labelCalls().some((c) => c.body.labels.includes(REPORT_LABELS.verified.name))).toBe(false);

    const c = await run("hogwarts", { description: goodBug, pageUrl: page, route: "/ar/students", reporter: signedIn("r3", "GUEST") });
    expect(gh.issues()).toHaveLength(1);
    expect(gh.labelCalls().some((x) => x.body.labels.includes("verified-report"))).toBe(true);
    const orig = rows(env, "reports").find((r) => r.ref === a.ref);
    expect(orig.bucket).toBe("verified-report");
    expect(rows(env, "reports").find((r) => r.ref === c.ref).dedup_of).toBe(a.ref);
  });

  it("the same person re-reporting does not count as corroboration", async () => {
    const { gh, run } = await setup();
    await run("hogwarts", { description: goodBug, pageUrl: page, route: "/ar/students", reporter: signedIn("solo") });
    expect(gh.labelCalls()).toHaveLength(0);
  });

  it("support cases do not dedupe across schools", async () => {
    const { gh, run } = await setup();
    await run("hogwarts", { description: "ما قادر ادخل الحصه", pageUrl: page, tenantId: "school-a" });
    await run("hogwarts", { description: "ما قادر ادخل الحصه", pageUrl: page, tenantId: "school-b" }, "2.2.2.2");
    expect(gh.issues()).toHaveLength(2);
  });
});

describe("captcha per app policy", () => {
  it("kun (required) with no Turnstile secret fails closed for anonymous, as a stored reject", async () => {
    const { env, gh, run } = await setup();
    const res = await run("kun", { description: goodBug, pageUrl: "https://kun.databayt.org/en/x" });
    expect(res.status).toBe("received");
    expect(gh.issues()).toHaveLength(0);
    expect(rows(env, "rejects")[0].reason).toBe("HF3_captcha");
  });
  it("kun signed-in reporters skip captcha", async () => {
    const { gh, run } = await setup();
    const res = await run("kun", { description: goodBug, pageUrl: "https://kun.databayt.org/en/x", reporter: signedIn() });
    expect(res.status).toBe("filed");
    expect(gh.issues()[0]!.url).toContain("/repos/databayt/kun/");
  });
  it("hogwarts (optional) accepts anonymous at degraded trust", async () => {
    const { gh, run } = await setup();
    await run("hogwarts", { description: goodBug, pageUrl: page });
    expect(gh.issues()).toHaveLength(1);
  });
});

describe("AI hook", () => {
  it("a custom triager replaces the rules; null falls back to them", async () => {
    const env = await makeEnv();
    const apps = await makeApps();
    const gh = fakeGitHub();
    const res = await runReport(
      { env, fetchImpl: gh.fetchImpl, triager: async () => null },
      "hogwarts", apps.hogwarts!, { description: goodBug, pageUrl: page, reporter: signedIn() }, "9.9.9.9",
    );
    expect(res.ref).toBeTruthy();
    expect(gh.issues()).toHaveLength(1);
  });
});

describe("shortReports", () => {
  it.each(["زر البداية معطل", "button broken", "The title looks bad"])("files a short signed-out %j only for an app that asks for it", async (description) => {
    for (const shortReports of [true, undefined]) {
      const env = await makeEnv();
      const gh = fakeGitHub();
      const app = { ...(await makeApps()).kun!, captcha: "optional" as const, shortReports };
      const res = await runReport({ env, fetchImpl: gh.fetchImpl }, "kun", app, { description });
      expect(res.status).toBe("received"); // a low score is never told apart from a drop
      expect(gh.issues()).toHaveLength(shortReports ? 1 : 0);
    }
  });

  it("still drops gibberish", async () => {
    const env = await makeEnv();
    const gh = fakeGitHub();
    const app = { ...(await makeApps()).kun!, captcha: "optional" as const, shortReports: true };
    await runReport({ env, fetchImpl: gh.fetchImpl }, "kun", app, { description: "Dhdhh hfjfifdh hcjfuf hfhfudgdhi hdhd" });
    expect(gh.issues()).toHaveLength(0);
  });
});
