/** Metadata on the issue, proof, priority, grouping, the judge's routes and the upload tickets. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { contextSchema } from "../src/context";
import { parseDevice } from "../src/device";
import { proofOf, routeShape, signatureOf } from "../src/failure";
import { impactOf, priorityOf } from "../src/priority";
import { sha256Hex } from "../src/security";
import { safePath } from "../src/text";
import { fakeGitHub, HOGWARTS_KEY, makeEnv } from "./helpers/env";

const UA = {
  android: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Safari/605.1.15",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0",
};

describe("device", () => {
  it("names the browser, the system and the form, and leaves out versions browsers freeze", () => {
    expect(parseDevice(UA.android)).toEqual({ browser: "Chrome 142", os: "Android", form: "phone" });
    expect(parseDevice(UA.android, { os: "Android 15" }).os).toBe("Android 15");
    expect(parseDevice(UA.samsung)).toEqual({ browser: "Samsung Internet 27", os: "Android 14", form: "phone" });
    expect(parseDevice(UA.iphone)).toEqual({ browser: "Safari 18", os: "iOS 18.5", form: "phone" });
    expect(parseDevice(UA.mac)).toEqual({ browser: "Safari 18", os: "macOS", form: "desktop" });
    expect(parseDevice(UA.mac, { touch: true })).toEqual({ browser: "Safari 18", os: "iPadOS", form: "tablet" });
    expect(parseDevice(UA.edge)).toEqual({ browser: "Edge 142", os: "Windows", form: "desktop" });
    expect(parseDevice(undefined)).toEqual({ browser: undefined, os: undefined, form: "desktop" });
  });
});

describe("context", () => {
  it("drops a bad field or row and keeps the rest", () => {
    const c = contextSchema.parse({
      surface: "fridge", build: "a3d2e0d8b", online: "yes", pixelRatio: 3, digest: "x y<script>",
      lastPages: ["/ar/a?token=1", 7, "/ar/b"], failedRequests: [{ method: "post", path: "/api/x?pin=1234", status: 500 }, { status: "no" }],
    });
    expect(c).toMatchObject({ build: "a3d2e0d8b", pixelRatio: 3, lastPages: ["/ar/a", "/ar/b"], failedRequests: [{ method: "POST", path: "/api/x", status: 500 }] });
    expect([c.surface, c.online, c.digest]).toEqual([undefined, undefined, undefined]);
  });
  it("a secret in a path is hidden; ordinary ids and words stay", () => {
    expect(safePath("/reset/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9?x=1")).toBe("/reset/[id]");
    expect(safePath("/ar/exams/cmu8b8skl0000sd86bswyr9t3/edit")).toBe("/ar/exams/cmu8b8skl0000sd86bswyr9t3/edit");
  });
});

describe("proof and signature", () => {
  it("a digest, a 5xx or a real console error is a signal; noise and a 4xx are not", () => {
    const p = (context: object | undefined, consoleErrors: string[] = []) => proofOf({ consoleErrors, context: context as never });
    expect(p(undefined)).toBe("none");
    expect(p({ digest: "123" })).toBe("signal");
    expect(p({ failedRequests: [{ method: "GET", path: "/x", status: 503 }] })).toBe("signal");
    expect(p({ failedRequests: [{ method: "GET", path: "/x", status: 404 }] })).toBe("none");
    expect(p(undefined, ["ResizeObserver loop completed with undelivered notifications."])).toBe("none");
    expect(p(undefined, ["TypeError: x is undefined"])).toBe("signal");
  });
  it("one failure on two schools' ids is one signature", () => {
    expect(routeShape("/ar/exams/cmu8b8skl0000sd86bswyr9t3/edit")).toBe("/exams/*/edit");
    const s = (path: string) => signatureOf({ context: { failedRequests: [{ method: "GET", path, status: 500 }] } as never });
    expect(s("/ar/exams/cmu8b8skl0000sd86bswyr9t3")).toBe(s("/en/exams/cmqqh33xs0000sd86bswyr9aa"));
  });
});

describe("priority", () => {
  const f = { kind: "bug", impact: "blocked", proof: "none", others: 0, realSchool: true, role: "STUDENT", hasEvidence: false } as const;
  it("reads the impact from the words, Arabic too", () => {
    expect(impactOf("لم استطيع الدخول للحصة", "other", "bug")).toBe("blocked");
    expect(impactOf("the exam is not visible to the student", "other", "bug")).toBe("wrong-data");
    expect(impactOf("breadcrumb is not fully internationalized", "other", "bug")).toBe("visual");
    expect(impactOf("anything", "other", "support")).toBe("blocked");
  });
  it("more people, a real school and proof raise it; the role only nudges it", () => {
    expect(priorityOf(f)).toEqual({ points: 55, priority: "P2" });
    expect(priorityOf({ ...f, proof: "signal" }).priority).toBe("P1");
    expect(priorityOf({ ...f, others: 3 }).priority).toBe("P0");
    expect(priorityOf({ ...f, others: 9 }).points).toBe(priorityOf({ ...f, others: 3 }).points);
    expect(priorityOf({ ...f, role: "ADMIN" }).points - priorityOf(f).points).toBe(10);
    expect(priorityOf({ ...f, kind: "feature", others: 3 }).priority).toBe("P3");
    expect(priorityOf({ ...f, impact: "visual", realSchool: false, severity: "critical" }).priority).toBe("P1");
  });
});

// ---- over HTTP ------------------------------------------------------------------------------------------

const JUDGE = "judge-key";
const TENANT = "cmu8b8skl0000sd86bswyr9t3";
const school = "https://alabidae.balqalam.com/ar/live";
let gh: ReturnType<typeof fakeGitHub>;
beforeEach(() => { gh = fakeGitHub(); vi.stubGlobal("fetch", (u: string, i?: RequestInit) => gh.fetchImpl(u, i)); });
afterEach(() => vi.unstubAllGlobals());

const env0 = async () => makeEnv({ JUDGE_KEY_HASH: await sha256Hex(JUDGE), UPLOAD_TICKET_SECRET: "ticket" });
const call = (env: any, path: string, init: RequestInit = {}) => worker.fetch(new Request("https://report.databayt.org" + path, init), env);
const send = async (env: any, body: object) => (await call(env, "/v1/reports", {
  method: "POST", headers: { "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY, "content-type": "application/json" }, body: JSON.stringify(body),
})).json() as Promise<any>;
const judge = (env: any, path: string, body?: object, key = JUDGE) =>
  call(env, path, { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${key}` }, body: body && JSON.stringify(body) });

describe("the issue", () => {
  it("shows clean lines, never the raw user agent", async () => {
    const env = await env0();
    await send(env, {
      description: "the exam is not visible to the student", pageUrl: school, reporter: { id: "u1", role: "TEACHER" }, userAgent: UA.samsung, viewport: "360x780", dir: "rtl", locale: "ar",
      context: { surface: "pwa", build: "a3d2e0d8b", screen: "1080x2340", pixelRatio: 3, touch: true, online: true, connection: "4g", sincePageLoadSec: 35.4, timeZone: "Africa/Khartoum",
        lastPages: ["/ar/exams", "/ar/live"], digest: "287341", failedRequests: [{ method: "GET", path: "/api/exams", status: 500, requestId: "8f1-KRT" }] },
    });
    const { body, labels } = gh.issues()[0]!.body;
    expect(body).toContain("- **Client**: installed web app · build a3d2e0d8b");
    expect(body).toContain("- **Device**: phone · Samsung Internet 27 · Android 14 · window 360x780 · screen 1080x2340 @3 · touch");
    expect(body).toContain("- **State**: online · 4g · 35 s after the page loaded · Africa/Khartoum");
    expect(body).toContain("- **Came from**: `/ar/exams` → `/ar/live`");
    expect(body).toContain("500  GET  /api/exams  8f1-KRT");
    expect(body).toContain("- **Priority**: P1 (65) · proof: signal");
    expect(body).not.toContain("Mozilla");
    expect(labels).toContain("P1");
  });
  it("a link to the app's own page is a report, not link spam (hogwarts#366)", async () => {
    const env = await env0();
    await send(env, { description: "https://x.balqalam.com/ar/live-classes \nlive-classes is broken", reporter: { id: "u1" } });
    expect(gh.issues()).toHaveLength(1);
  });
  it("the demo school's users are not team", async () => {
    const env = await env0();
    await send(env, { description: "the exam list is empty here", pageUrl: "https://demo.balqalam.com/ar", reporter: { id: "u1", role: "STUDENT", email: "student@databayt.org" } });
    expect(gh.issues()[0]!.body.body).toContain("- **Reporter**: STUDENT (id:u1…)");
    await send(env, { description: "fees page shows the wrong total", pageUrl: "https://alabidae.balqalam.com/ar", reporter: { id: "u2", role: "ADMIN", email: "ali@databayt.org" } });
    expect(gh.issues()[1]!.body.body).toContain("- **Reporter**: team · ADMIN");
  });
});

describe("grouping", () => {
  it("one class nobody can enter is one case: the priority rises and nobody's words are posted", async () => {
    const env = await env0();
    const at = { pageUrl: school, tenantId: TENANT };
    const first = await send(env, { ...at, description: "لم استطيع الدخول للحصة", reporter: { id: "u1", role: "STUDENT" } });
    await send(env, { ...at, description: "لا استطيع الدخول ل حصة الرياضيات انا الطالبة سلمى", reporter: { id: "u2", role: "STUDENT" } });
    await send(env, { ...at, description: "لا استطيع حضور الحصص من داخل التطبيق", reporter: { id: "u3", role: "STUDENT" }, pageUrl: "https://alabidae.balqalam.com/ar/app" });
    expect(gh.issues()).toHaveLength(1);
    expect(gh.comments()).toHaveLength(2);
    expect(JSON.stringify(gh.calls)).not.toContain("سلمى");
    const { reports } = await (await judge(env, "/v1/queue?waiting=1")).json() as any;
    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({ ref: first.ref, reporters: 3, topic: "live-class", priority: "P1", tenant: "alabidae" });
  });
  it("another school, and two people who each lost a password, stay apart", async () => {
    const env = await env0();
    await send(env, { description: "لم استطيع الدخول للحصة", tenantId: TENANT, reporter: { id: "u1" } });
    await send(env, { description: "لا استطيع حضور الحصة اليوم", tenantId: "another", reporter: { id: "u2" } });
    await send(env, { description: "نسيت كلمة المرور الخاصة بي", tenantId: TENANT, reporter: { id: "u3" } });
    await send(env, { description: "الرمز السري لا يقبله الموقع عندي", tenantId: TENANT, reporter: { id: "u4" } });
    expect(gh.issues()).toHaveLength(4);
  });
  it("the same server failure is one problem, whatever the words", async () => {
    const env = await env0();
    const context = { digest: "9911" };
    await send(env, { description: "exam paper is not visible after creating", reporter: { id: "u1" }, context });
    await send(env, { description: "الصفحة تعرض خطأ عند الحفظ", reporter: { id: "u2" }, context });
    expect(gh.issues()).toHaveLength(1);
  });
});

describe("the judge's routes", () => {
  it("need the judge's key: an app key, a wrong key or no configured key do not open them", async () => {
    const env = await env0();
    expect((await call(env, "/v1/queue", { headers: { "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY } })).status).toBe(401);
    expect((await judge(env, "/v1/queue", undefined, "nope")).status).toBe(401);
    expect((await judge(await makeEnv(), "/v1/queue")).status).toBe(401);
    expect((await judge(await makeEnv({ JUDGE_KEY_HASH: await sha256Hex("") }), "/v1/queue", undefined, "")).status).toBe(401);
  });
  it("a report is read with its words, decided, and leaves the waiting queue", async () => {
    const env = await env0();
    const { ref } = await send(env, { description: "لم استطيع الدخول للحصة", tenantId: TENANT, pageUrl: school, userAgent: UA.iphone, reporter: { id: "u1", role: "STUDENT" } });
    const r = await (await judge(env, `/v1/reports/${ref}`)).json() as any;
    expect(r).toMatchObject({ description: "لم استطيع الدخول للحصة", role: "STUDENT", team: false, verdict: null, input: { userAgent: UA.iphone } });
    expect(r.input.issueBody).toBeUndefined();
    const d = await (await judge(env, `/v1/reports/${ref}/decision`, { verdict: "support", by: "auto", kind: "support", confidence: 8, reasonEn: "Call 0912345678" })).json() as any;
    expect(d).toMatchObject({ verdict: "support", decidedBy: "auto", decision: { confidence: 8, reasonEn: "Call [phone]" } });
    expect((await judge(env, `/v1/reports/${ref}/decision`, { verdict: "reject", by: "auto" })).status).toBe(409); // another machine, a moment later
    expect((await (await judge(env, "/v1/queue?waiting=1")).json() as any).reports).toHaveLength(0);
    expect((await (await judge(env, "/v1/queue")).json() as any).reports).toHaveLength(1);
  });
  it("a person's decision stands against the judge, and undo puts the report back", async () => {
    const env = await env0();
    const { ref } = await send(env, { description: "the exam list is empty here", reporter: { id: "u1" } });
    const decide = (b: object) => judge(env, `/v1/reports/${ref}/decision`, b);
    expect((await decide({ verdict: "take", by: "abdout" })).status).toBe(200);
    expect((await decide({ verdict: "reject", by: "auto" })).status).toBe(409);
    // the labels of the take and of the fixer have moved it on by now
    await env.DB.prepare("UPDATE reports SET status = 'in-progress' WHERE ref = ?").bind(ref).run();
    expect((await (await decide({ verdict: "undo", by: "abdout" })).json() as any).status).toBe("open");
    expect((await (await judge(env, "/v1/queue?waiting=1")).json() as any).reports).toHaveLength(1);
    expect((await decide({ verdict: "burn", by: "auto" })).status).toBe(422);
    expect((await judge(env, "/v1/reports/rp0000000000")).status).toBe(404);
  });
});

describe("upload tickets", () => {
  const ask = (env: any, body: object) => call(env, "/v1/uploads/ticket", { method: "POST", headers: { "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY }, body: JSON.stringify(body) });
  const put = (env: any, url: string, bytes: Uint8Array<ArrayBuffer>) => call(env, url.replace("https://report.databayt.org", ""), { method: "PUT", body: bytes, headers: { "content-length": String(bytes.length) } });

  it("a video goes up once, with its own ticket only, and the judge reads it back", async () => {
    const env = await env0();
    const t = await (await ask(env, { contentType: "video/mp4", size: 4 })).json() as any;
    const bytes = new Uint8Array([1, 2, 3, 4]);
    expect((await put(env, t.url.replace(/sig=\w/, "sig=z"), bytes)).status).toBe(403);
    expect((await put(env, t.url.replace("size=4", "size=5"), bytes)).status).toBe(403);
    expect((await put(env, t.url, new Uint8Array([1]))).status).toBe(400);
    expect((await put(env, t.url, bytes)).status).toBe(201);
    expect((await put(env, t.url, bytes)).status).toBe(409);
    const { ref } = await send(env, { description: "the exam list is empty here", reporter: { id: "u1" }, evidence: [t.key] });
    const got = await judge(env, `/v1/reports/${ref}/evidence/0`);
    expect([got.status, got.headers.get("content-type"), (await got.arrayBuffer()).byteLength]).toEqual([200, "video/mp4", 4]);
    expect((await judge(env, `/v1/reports/${ref}/evidence/1`)).status).toBe(404);
  });
  it("refuses a wrong type, a file over the cap, and another app's key in a report", async () => {
    const env = await env0();
    expect((await ask(env, { contentType: "text/html", size: 4 })).status).toBe(415);
    expect((await ask(env, { contentType: "video/mp4", size: 200 * 1024 * 1024 })).status).toBe(413);
    expect(await send(env, { description: "the exam list is empty here", evidence: ["uploads/kun/20261215/a.png"] })).toEqual({ error: "unknown upload key" });
  });
});
