/** The issue queue: opened -> waits -> one machine -> done, and everything that must stay out. */
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { handleIssues, onIssueEvent, refuse } from "../src/issues";
import { sha256Hex } from "../src/security";
import { makeEnv } from "./helpers/env";

const KEY = "judge-key";
const ctx = { waitUntil() {}, passThroughOnException() {} } as any;
const call = (env: any, path: string, body?: object, key = KEY) =>
  worker.fetch(new Request(`https://report.databayt.org${path}`, { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${key}` }, body: body && JSON.stringify(body) }), env, ctx);
const env0 = async (over: object = {}) => {
  const env = (await makeEnv({ JUDGE_KEY_HASH: await sha256Hex(KEY) })) as any;
  await call(env, "/v1/issues/config", { on: true, repos: ["kun"], delay: 0, lead: "abdout", ...over });
  return env;
};
const issue = (o: object = {}) => ({ number: 7, title: "Fix the thing", body: "It is broken", user: { login: "abdout", type: "User" }, author_association: "MEMBER", labels: [], ...o });
const ev = (action: string, o: object = {}, extra: object = {}) => ({ action, repository: { full_name: "databayt/kun" }, issue: issue(o), ...extra });
const next = async (env: any, by = "mac") => ((await (await call(env, "/v1/issues/next", { by })).json()) as any).issue;
const list = async (env: any) => ((await (await call(env, "/v1/issues")).json()) as any).issues;

describe("what joins the queue", () => {
  it("takes a teammate's issue and nothing a stranger, a bot, a script or another door wrote", () => {
    expect(refuse(issue())).toBeNull();
    expect(refuse(issue({ author_association: "NONE" }))).toBe("not from the team");
    expect(refuse(issue({ author_association: "CONTRIBUTOR" }))).toBe("not from the team");
    expect(refuse(issue({ user: { login: "x", type: "Bot" } }))).toBe("a bot opened it");
    for (const body of ["a\n<!-- kun: task=x -->", "<!-- kun-toolkit: [] -->", "<!-- report-service ref:rp0123456789 -->"]) expect(refuse(issue({ body }))).toBe("written by a script or a session");
    for (const name of ["report", "needs:human", "queue", "auto:aseel", "claimed:mac", "rate:1", "film", "domains", "stage:draft", "engine-decision"]) expect(refuse(issue({ labels: [{ name }] }))).toBe(`labelled ${name}`);
    expect(refuse(issue({ pull_request: {} }))).toBe("a pull request");
  });
  it("is off without its setting, and for a repo the setting does not name", async () => {
    const bare = (await makeEnv({ JUDGE_KEY_HASH: await sha256Hex(KEY) })) as any;
    expect(await onIssueEvent(bare, "issues", ev("opened"))).toBeNull();
    const env = await env0();
    expect(await onIssueEvent(env, "issues", { ...ev("opened"), repository: { full_name: "databayt/hogwarts" } })).toBeNull();
    await call(env, "/v1/issues/config", { on: false, repos: ["kun"], lead: "abdout" });
    expect(await onIssueEvent(env, "issues", ev("opened"))).toBeNull();
    expect((await (await call(env, "/v1/issues/next", { by: "mac" })).json()) as any).toEqual({ issue: null, off: true });
  });
});

describe("a machine", () => {
  it("gets nothing before the delay, and an edit starts the delay again", async () => {
    const env = await env0({ delay: 300 });
    expect(await onIssueEvent(env, "issues", ev("opened"))).toBe("queued");
    expect(await next(env)).toBeNull();
    env.db.prepare("UPDATE issues SET ready_at = 1").bind().run();
    expect(await onIssueEvent(env, "issues", ev("edited", { title: "Fix it well" }))).toBe("waits again");
    expect(await next(env)).toBeNull();
    env.db.prepare("UPDATE issues SET ready_at = 1").bind().run();
    expect((await next(env)).title).toBe("Fix it well");
  });
  it("is the only one to get an issue; P0 goes first", async () => {
    const env = await env0();
    await onIssueEvent(env, "issues", ev("opened"));
    await onIssueEvent(env, "issues", ev("opened", { number: 8, labels: [{ name: "P0" }] }));
    const got = await Promise.all(["a", "b", "c", "d"].map((m) => next(env, m)));
    expect(got.filter(Boolean).map((i: any) => i.number).sort()).toEqual([7, 8]);
    expect(got[0].number).toBe(8);
  });
  it("is given only the repos it can work in", async () => {
    const env = await env0({ repos: ["kun", "mkan"] });
    await onIssueEvent(env, "issues", { ...ev("opened"), repository: { full_name: "databayt/mkan" } });
    const ask = async (repos: string[]) => ((await (await call(env, "/v1/issues/next", { by: "laptop", repos })).json()) as any).issue;
    expect(await ask(["kun"])).toBeNull();
    expect(await ask([])).toBeNull();
    expect((await list(env))[0]).toMatchObject({ state: "waiting", tries: 0 });
    expect((await ask(["kun", "mkan"])).repo).toBe("mkan");
  });
  it("that died loses it; after three the owner is asked", async () => {
    const env = await env0();
    await onIssueEvent(env, "issues", ev("opened"));
    for (const m of ["a", "b", "c"]) {
      expect((await next(env, m)).by).toBe(m);
      expect(await next(env, "z")).toBeNull();
      env.db.prepare("UPDATE issues SET until = 1").bind().run();
    }
    expect(await next(env, "d")).toBeNull();
    expect((await list(env))[0].state).toBe("asks");
  });
  it("renews, puts back without using up a try, and cannot touch another machine's", async () => {
    const env = await env0();
    await onIssueEvent(env, "issues", ev("opened"));
    await next(env, "a");
    const st = (by: string, state: string) => call(env, "/v1/issues/state", { repo: "kun", number: 7, by, state });
    expect((await st("b", "done")).status).toBe(409);
    expect((await st("a", "running")).status).toBe(200);
    expect(((await (await st("a", "waiting")).json()) as any).issue).toMatchObject({ state: "waiting", tries: 0 });
    await next(env, "b");
    expect((await st("b", "done")).status).toBe(200);
    expect(await next(env, "c")).toBeNull();
  });
  it("waits on an open request until one arrives", async () => {
    const env = await env0();
    let naps = 0;
    const res = await handleIssues(new Request("https://x/v1/issues/next", { method: "POST", body: JSON.stringify({ by: "a", wait: 20 }) }), env, "/v1/issues/next", async () => {
      if (++naps === 2) await onIssueEvent(env, "issues", ev("opened"));
    });
    expect(((await res!.json()) as any).issue.number).toBe(7);
    expect(naps).toBe(2);
  });
});

describe("people", () => {
  it("a teammate's issue runs only after the lead's yes, and an edit takes the yes back", async () => {
    const env = await env0();
    const ali = { user: { login: "ali-aseil", type: "User" } };
    await onIssueEvent(env, "issues", ev("opened", ali));
    expect((await list(env))[0].approved).toBe(false);
    const say = (login: string, body: string) => onIssueEvent(env, "issue_comment", ev("created", ali, { comment: { body, user: { login } } }));
    expect(await say("ali-aseil", "yes")).toBeNull();
    expect(await say("abdout", "yesterday it worked")).toBeNull();
    expect(await say("abdout", "Yes, go")).toBe("approved");
    expect((await list(env))[0].approved).toBe(true);
    await onIssueEvent(env, "issues", ev("edited", ali));
    expect((await list(env))[0].approved).toBe(false);
    expect(await say("abdout", "نعم")).toBe("approved");
  });
  it("closing or keeping an issue takes it off the list; a running one is left to its machine", async () => {
    const env = await env0();
    await onIssueEvent(env, "issues", ev("opened"));
    expect(await onIssueEvent(env, "issues", ev("labeled", {}, { label: { name: "needs:human" } }))).toBe("gone");
    expect(await onIssueEvent(env, "issues", ev("reopened"))).toBe("queued");
    await next(env, "a");
    expect(await onIssueEvent(env, "issues", ev("closed"))).toBeNull();
    await call(env, "/v1/issues/state", { repo: "kun", number: 7, by: "a", state: "done" });
    expect(await onIssueEvent(env, "issues", ev("reopened"))).toBeNull();
    expect(await onIssueEvent(env, "issues", ev("reopened", { number: 3 }))).toBeNull();
    expect(await onIssueEvent(env, "issues", ev("opened"))).toBeNull();
  });
  it("the machine's own needs:human label, arriving late, does not hide the issue it asks about", async () => {
    const env = await env0();
    await onIssueEvent(env, "issues", ev("opened"));
    await next(env, "a");
    await call(env, "/v1/issues/state", { repo: "kun", number: 7, by: "a", state: "asks", why: "which one?" });
    expect(await onIssueEvent(env, "issues", ev("labeled", {}, { label: { name: "needs:human" } }))).toBeNull();
    expect((await list(env))[0].state).toBe("asks");
    expect(await onIssueEvent(env, "issues", ev("closed"))).toBe("gone");
  });
  it("the list needs the key", async () => {
    const env = await env0();
    expect((await call(env, "/v1/issues", undefined, "nope")).status).toBe(401);
    expect((await call(env, "/v1/issues/state", { repo: "kun" })).status).toBe(422);
  });
});
