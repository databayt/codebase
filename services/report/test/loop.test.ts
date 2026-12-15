/** The loop on many machines: one holder, one pause, one board. */
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { sha256Hex } from "../src/security";
import { makeEnv } from "./helpers/env";

const KEY = "judge-key";
const env0 = async () => makeEnv({ JUDGE_KEY_HASH: await sha256Hex(KEY) });
const call = (env: any, path: string, body?: object, key = KEY) =>
  worker.fetch(new Request(`https://report.databayt.org${path}`, { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${key}` }, body: body && JSON.stringify(body) }), env, { waitUntil() {}, passThroughOnException() {} } as any);
const read = async (env: any) => (await call(env, "/v1/loop")).json() as any;

describe("claims", () => {
  it("one of many machines gets the report; it may renew, and another gets it after a release", async () => {
    const env = await env0();
    const ask = (by: string, ttl = 600) => call(env, "/v1/claims", { key: "judge:rp0123456789", by, ttl });
    const all = await Promise.all(["ali", "samia", "abdout", "moed"].map((by) => ask(by)));
    expect(all.filter((r) => r.status === 200)).toHaveLength(1);
    const holder = ((await all.find((r) => r.status === 200)!.json()) as any).by;
    expect((await ask(holder)).status).toBe(200);
    const other = holder === "ali" ? "moed" : "ali";
    const no = await ask(other);
    expect([no.status, ((await no.json()) as any).by]).toEqual([409, holder]);
    await call(env, "/v1/claims/release", { key: "judge:rp0123456789", by: other });
    expect((await ask(other)).status).toBe(409);
    await call(env, "/v1/claims/release", { key: "judge:rp0123456789", by: holder });
    expect((await ask(other)).status).toBe(200);
  });
  it("a machine that died holds nothing for good", async () => {
    const env = await env0();
    await call(env, "/v1/claims", { key: "fix:hogwarts#9", by: "ali", ttl: 600 });
    env.db.prepare("UPDATE claims SET until = 1").bind().run();
    expect((await call(env, "/v1/claims", { key: "fix:hogwarts#9", by: "moed", ttl: 600 })).status).toBe(200);
  });
  it("needs the key and a known kind of claim", async () => {
    const env = await env0();
    expect((await call(env, "/v1/claims", { key: "fix:x#1", by: "ali", ttl: 600 }, "nope")).status).toBe(401);
    expect((await call(env, "/v1/loop", undefined, "nope")).status).toBe(401);
    expect((await call(env, "/v1/claims", { key: "steal:x#1", by: "ali", ttl: 600 })).status).toBe(422);
    expect((await call(env, "/v1/loop/other", {})).status).toBe(404);
  });
});

describe("the shared state", () => {
  it("the loop may stop itself, only a person starts it again", async () => {
    const env = await env0();
    expect((await read(env)).paused).toBeNull();
    await call(env, "/v1/loop/pause", { on: true, by: "auto", why: "rolled back" });
    expect((await read(env)).paused).toMatchObject({ by: "auto", why: "rolled back" });
    expect((await call(env, "/v1/loop/pause", { on: false, by: "auto" })).status).toBe(403);
    expect((await read(env)).paused).not.toBeNull();
    await call(env, "/v1/loop/pause", { on: false, by: "abdout" });
    expect((await read(env)).paused).toBeNull();
  });
  it("one config for everyone, and work that is merged field by field", async () => {
    const env = await env0();
    await call(env, "/v1/loop/config", { enabled: true, since: "2026-12-15T00:00:00+02:00" });
    await call(env, "/v1/loop/work", { repo: "hogwarts", number: 9, stage: "fixing", by: "ali", why: "the query drops it" });
    await call(env, "/v1/loop/work", { repo: "hogwarts", number: 9, stage: "tonight", commit: "a".repeat(40), why: null });
    const s = await read(env);
    expect(s.config).toEqual({ enabled: true, since: "2026-12-15T00:00:00+02:00" });
    expect(s.work).toHaveLength(1);
    expect(s.work[0]).toMatchObject({ repo: "hogwarts", number: 9, stage: "tonight", by: "ali", commit: "a".repeat(40) });
    expect("why" in s.work[0]).toBe(false);
  });
});
