import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import worker from "../src/index";
import { HOGWARTS_KEY, KUN_KEY, fakeGitHub, goodBug, makeEnv } from "./helpers/env";
import { originAllowed } from "../src/security";

const call = (env: any, path: string, init: RequestInit & { headers?: Record<string, string> } = {}) =>
  worker.fetch(new Request("https://report.databayt.org" + path, init), env);
const hw = (extra: Record<string, string> = {}) => ({ "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY, "content-type": "application/json", ...extra });

let gh: ReturnType<typeof fakeGitHub>;
beforeEach(() => {
  gh = fakeGitHub();
  vi.stubGlobal("fetch", (u: string, i?: RequestInit) => gh.fetchImpl(u, i));
});
afterEach(() => vi.unstubAllGlobals());

const post = (env: any, body: object, headers = hw()) => call(env, "/v1/reports", { method: "POST", headers, body: JSON.stringify(body) });

describe("app key auth", () => {
  it("wrong key, unknown app and missing headers are 401", async () => {
    const env = await makeEnv();
    const body = { description: goodBug };
    expect((await post(env, body, hw({ "x-app-key": "nope" }))).status).toBe(401);
    expect((await post(env, body, hw({ "x-app-id": "ghost" }))).status).toBe(401);
    expect((await post(env, body, { "content-type": "application/json" } as any)).status).toBe(401);
    // a key is per app: hogwarts' key does not open kun
    expect((await post(env, body, hw({ "x-app-id": "kun" }))).status).toBe(401);
    expect(gh.issues()).toHaveLength(0);
  });
  it("prototype keys cannot be used as an app id", async () => {
    const env = await makeEnv();
    expect((await post(env, { description: goodBug }, hw({ "x-app-id": "constructor" }))).status).toBe(401);
  });
  it("the right key files and returns {ref,status,issue}", async () => {
    const env = await makeEnv();
    const res = await post(env, { description: goodBug, pageUrl: "https://a.balqalam.com/x", reporter: { id: "u1", role: "TEACHER" } });
    expect(res.status).toBe(200);
    const j: any = await res.json();
    expect(j.ref).toMatch(/^rp/);
    expect(["received", "filed"]).toContain(j.status);
  });
});

describe("the visitor behind an app's server", () => {
  it("is the forwarded address, so two visitors of one school do not share a limit", async () => {
    const env = await makeEnv();
    const from = (ip: string) => hw({ "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": ip });
    await post(env, { description: goodBug }, from("198.51.100.1"));
    await post(env, { description: goodBug }, from("198.51.100.2"));
    await post(env, { description: goodBug }, from("198.51.100.2, 203.0.113.9"));
    const keys = (env as any).db.raw.prepare("SELECT reporter_key FROM rejects UNION ALL SELECT reporter_key FROM reports").all().map((r: any) => r.reporter_key);
    expect(new Set(keys).size).toBe(2);
    expect(keys).toHaveLength(2); // the third is the second visitor again, so it is a repeat and not a new report
  });
});

describe("origin check", () => {
  it("a browser Origin outside the app's list is 403; none (Android) and allowed ones pass", async () => {
    const env = await makeEnv();
    const body = { description: goodBug, reporter: { id: "u1" } };
    expect((await post(env, body, hw({ origin: "https://evil.example.com" }))).status).toBe(403);
    expect((await post(env, body, hw({ origin: "https://kun.databayt.org" }))).status).toBe(403); // kun's origin, hogwarts' key
    const ok = await post(env, body, hw({ origin: "https://alabidae.balqalam.com" }));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://alabidae.balqalam.com");
    expect((await post(env, body, hw())).status).toBe(200);
  });
  it("matcher: wildcard host, port wildcard, scheme", () => {
    const list = ["https://*.balqalam.com", "http://localhost:*", "https://kun.databayt.org"];
    expect(originAllowed("https://a.b.balqalam.com", list)).toBe(true);
    expect(originAllowed("https://balqalam.com", list)).toBe(true);
    expect(originAllowed("http://localhost:3000", list)).toBe(true);
    expect(originAllowed("http://balqalam.com", list)).toBe(false);
    expect(originAllowed("https://evilbalqalam.com", list)).toBe(false);
    expect(originAllowed("https://kun.databayt.org:8443", list)).toBe(false);
  });
  it("preflight answers for any app origin", async () => {
    const env = await makeEnv();
    const res = await call(env, "/v1/reports", { method: "OPTIONS", headers: { origin: "https://kun.databayt.org" } });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://kun.databayt.org");
  });
});

describe("contract", () => {
  it("a reject looks like a success: a ref and status received", async () => {
    const env = await makeEnv();
    const res = await post(env, { description: "Dhdhh hfjfifdh hcjfuf hfhfudgdhi hdhd", reporter: { id: "u1" } });
    const j: any = await res.json();
    expect(res.status).toBe(200);
    expect(j.ref).toMatch(/^rp/);
    expect(j.status).toBe("received");
    expect(gh.issues()).toHaveLength(0);
  });
  it("unknown fields are ignored (additive contract)", async () => {
    const env = await makeEnv();
    const res = await post(env, { description: goodBug, reporter: { id: "u1", futureField: 1 }, somethingNew: true });
    expect(res.status).toBe(200);
  });
  it("a too-short description is a 422 with the field named", async () => {
    const env = await makeEnv();
    const res = await post(env, { description: "no" });
    expect(res.status).toBe(422);
    expect(((await res.json()) as any).issues[0].path).toBe("description");
  });
  it("a report cannot cite another app's upload", async () => {
    const env = await makeEnv();
    const res = await post(env, { description: goodBug, screenshotKey: "uploads/kun/20261202/abc.png" });
    expect(res.status).toBe(400);
  });
});

describe("uploads", () => {
  const form = (bytes: number[], type: string, size = bytes.length) => {
    const fd = new FormData();
    const buf = new Uint8Array(size);
    buf.set(bytes);
    fd.set("file", new File([buf], "f", { type }));
    return fd;
  };
  const up = (env: any, fd: FormData, headers: Record<string, string> = {}) =>
    call(env, "/v1/uploads", { method: "POST", headers: { "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY, ...headers }, body: fd });

  it("stores a png under the app prefix and returns the key", async () => {
    const env = await makeEnv();
    const res = await up(env, form([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0], "image/png"));
    expect(res.status).toBe(201);
    const { key } = (await res.json()) as any;
    expect(key).toMatch(/^uploads\/hogwarts\/\d{8}\/[0-9a-f]{24}\.png$/);
    expect(env.r2.store.has(key)).toBe(true);
    // and that key can be cited by a report
    expect((await post(env, { description: goodBug, screenshotKey: key })).status).toBe(200);
  });
  it("rejects wrong types, spoofed content types and oversize files", async () => {
    const env = await makeEnv();
    expect((await up(env, form([0x25, 0x50, 0x44, 0x46], "image/png"))).status).toBe(415); // pdf bytes claiming png
    expect((await up(env, form([0xff, 0xd8, 0xff, 0], "image/jpeg", 2 * 1024 * 1024 + 1))).status).toBe(413);
    expect((await up(env, form([0x1a, 0x45, 0xdf, 0xa3], "audio/webm", 3 * 1024 * 1024 + 1))).status).toBe(413);
    expect((await up(env, form([0x1a, 0x45, 0xdf, 0xa3], "audio/webm", 1000))).status).toBe(201);
    expect(env.r2.store.size).toBe(1);
  });
  it("needs the app key", async () => {
    const env = await makeEnv();
    const fd = form([0x89, 0x50, 0x4e, 0x47], "image/png");
    expect((await up(env, fd, { "x-app-key": "bad" })).status).toBe(401);
  });
});

describe("GET /v1/reports/mine", () => {
  it("lists only that app's reports for that reporter", async () => {
    const env = await makeEnv();
    await post(env, { description: goodBug, reporter: { id: "u1", role: "ADMIN" }, pageUrl: "https://a.balqalam.com/x" });
    await post(env, { description: "ما قادر ادخل الحصه", reporter: { id: "u2" } });
    const res = await call(env, "/v1/reports/mine?reporter=u1", { headers: hw() });
    const j: any = await res.json();
    expect(j.reports).toHaveLength(1);
    expect(j.reports[0]).toMatchObject({ kind: "bug", status: "open" });
    expect(j.reports[0].ref).toMatch(/^rp/);
    expect(j.reports[0].updatedAt).toMatch(/T/);
    expect((await call(env, "/v1/reports/mine", { headers: hw() })).status).toBe(400);
    expect((await call(env, "/v1/reports/mine?reporter=u1", { headers: hw({ "x-app-key": "x" }) })).status).toBe(401);
    // kun sees none of hogwarts' reports
    const kun = await call(env, "/v1/reports/mine?reporter=u1", { headers: { "x-app-id": "kun", "x-app-key": KUN_KEY } });
    expect(((await kun.json()) as any).reports).toHaveLength(0);
  });
});
