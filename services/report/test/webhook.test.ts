import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import worker from "../src/index";
import { nextStatus } from "../src/status";
import { verifyGithubSignature } from "../src/security";
import { fakeGitHub, goodBug, makeEnv, HOGWARTS_KEY } from "./helpers/env";

async function sign(secret: string, body: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  return "sha256=" + [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

describe("verifyGithubSignature", () => {
  it("accepts the right HMAC, rejects tampering, wrong secret and missing header", async () => {
    const body = '{"a":1}';
    const sig = await sign("s3", body);
    expect(await verifyGithubSignature("s3", body, sig)).toBe(true);
    expect(await verifyGithubSignature("s3", body + " ", sig)).toBe(false);
    expect(await verifyGithubSignature("other", body, sig)).toBe(false);
    expect(await verifyGithubSignature("s3", body, null)).toBe(false);
    expect(await verifyGithubSignature("s3", body, "sha1=abc")).toBe(false);
    expect(await verifyGithubSignature("", body, sig)).toBe(false);
  });
});

describe("nextStatus", () => {
  it("open -> triaged -> in-progress -> resolved", () => {
    let s = nextStatus("open", { type: "labeled", label: "accepted" });
    expect(s).toBe("triaged");
    s = nextStatus(s, { type: "labeled", label: "stage:fix" });
    expect(s).toBe("in-progress");
    s = nextStatus(s, { type: "closed", stateReason: "completed" });
    expect(s).toBe("resolved");
  });
  it("closed as not planned", () => expect(nextStatus("triaged", { type: "closed", stateReason: "not_planned" })).toBe("closed-not-planned"));
  it("reopen returns to open; a closed issue is not moved by labels", () => {
    expect(nextStatus("resolved", { type: "reopened" })).toBe("open");
    expect(nextStatus("resolved", { type: "labeled", label: "stage:fix" })).toBe("resolved");
  });
  it("labels never move status backwards", () => {
    expect(nextStatus("in-progress", { type: "labeled", label: "accepted" })).toBe("in-progress");
    expect(nextStatus("open", { type: "labeled", label: "needs-human" })).toBe("open");
  });
  it("a human comment triages an open issue; a bot or service comment does not", () => {
    expect(nextStatus("open", { type: "commented" })).toBe("triaged");
    expect(nextStatus("open", { type: "commented", byBot: true })).toBe("open");
    expect(nextStatus("in-progress", { type: "commented" })).toBe("in-progress");
  });
});

describe("POST /v1/github/webhook", () => {
  let gh: ReturnType<typeof fakeGitHub>;
  beforeEach(() => { gh = fakeGitHub(); vi.stubGlobal("fetch", (u: string, i?: RequestInit) => gh.fetchImpl(u, i)); });
  afterEach(() => vi.unstubAllGlobals());

  const hook = async (env: any, event: string, payload: object, secret = "whsec") => {
    const raw = JSON.stringify(payload);
    return worker.fetch(
      new Request("https://report.databayt.org/v1/github/webhook", {
        method: "POST", body: raw,
        headers: { "x-github-event": event, "x-hub-signature-256": await sign(secret, raw), "content-type": "application/json" },
      }),
      env,
    );
  };
  const file = async (env: any) => {
    const res: any = await (await worker.fetch(new Request("https://report.databayt.org/v1/reports", {
      method: "POST",
      headers: { "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY, "content-type": "application/json" },
      body: JSON.stringify({ description: goodBug, reporter: { id: "u1", role: "ADMIN" }, pageUrl: "https://a.balqalam.com/x" }),
    }), env)).json();
    return res.ref as string;
  };
  const status = (env: any, ref: string) => (env.db.raw.prepare("SELECT status FROM reports WHERE ref = ?").get(ref) as any).status;
  const base = { repository: { full_name: "databayt/hogwarts" }, issue: { number: 101 } };

  it("a bad signature is 401 and changes nothing", async () => {
    const env = await makeEnv();
    const ref = await file(env);
    const res = await hook(env, "issues", { ...base, action: "closed" }, "wrong-secret");
    expect(res.status).toBe(401);
    expect(status(env, ref)).toBe("open");
  });

  it("drives the status for the matching ref through the lifecycle", async () => {
    const env = await makeEnv();
    const ref = await file(env);
    expect(status(env, ref)).toBe("open");
    await hook(env, "issues", { ...base, action: "labeled", label: { name: "accepted" } });
    expect(status(env, ref)).toBe("triaged");
    await hook(env, "issues", { ...base, action: "labeled", label: { name: "stage:fix" } });
    expect(status(env, ref)).toBe("in-progress");
    await hook(env, "issues", { ...base, action: "closed", issue: { number: 101, state_reason: "completed" } });
    expect(status(env, ref)).toBe("resolved");
    await hook(env, "issues", { ...base, action: "reopened" });
    expect(status(env, ref)).toBe("open");
    await hook(env, "issue_comment", { ...base, action: "created", comment: { body: "looking", user: { type: "User" } } });
    expect(status(env, ref)).toBe("triaged");
    await hook(env, "issues", { ...base, action: "closed", issue: { number: 101, state_reason: "not_planned" } });
    expect(status(env, ref)).toBe("closed-not-planned");
  });

  it("ignores other repos/issues, ping works, and the service's own comment does not triage", async () => {
    const env = await makeEnv();
    const ref = await file(env);
    expect((await hook(env, "ping", { zen: "x" })).status).toBe(200);
    await hook(env, "issues", { repository: { full_name: "databayt/other" }, issue: { number: 101 }, action: "closed" });
    await hook(env, "issues", { ...base, issue: { number: 999 }, action: "closed" });
    await hook(env, "issue_comment", { ...base, action: "created", comment: { body: "ack <!-- report-service ack -->", user: { type: "User" } } });
    expect(status(env, ref)).toBe("open");
  });

  it("mine reflects the webhook status", async () => {
    const env = await makeEnv();
    await file(env);
    await hook(env, "issues", { ...base, action: "closed", issue: { number: 101, state_reason: "completed" } });
    const res: any = await (await worker.fetch(new Request("https://report.databayt.org/v1/reports/mine?reporter=u1", {
      headers: { "x-app-id": "hogwarts", "x-app-key": HOGWARTS_KEY },
    }), env)).json();
    expect(res.reports[0].status).toBe("resolved");
  });
});
