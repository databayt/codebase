import { makeD1 } from "./d1";
import { sha256Hex } from "../../src/security";
import type { AppsMap, Env } from "../../src/types";

export const HOGWARTS_KEY = "hw-secret-key";
export const KUN_KEY = "kun-secret-key";

export async function makeApps(): Promise<AppsMap> {
  return {
    hogwarts: {
      keyHash: await sha256Hex(HOGWARTS_KEY),
      repo: "databayt/hogwarts",
      origins: ["https://*.balqalam.com", "https://balqalam.com", "http://localhost:*"],
      captcha: "optional",
      teamEmails: ["dev@balqalam.com"],
      teamDomains: ["@databayt.org"],
      teamHosts: ["demo.balqalam.com"],
      tenants: { cmu8b8skl0000sd86bswyr9t3: "alabidae" },
      supportLogin: "ali",
    },
    kun: {
      keyHash: await sha256Hex(KUN_KEY),
      repo: "databayt/kun",
      origins: ["https://kun.databayt.org"],
      captcha: "required",
      teamEmails: [],
    },
  };
}

export class FakeR2 {
  store = new Map<string, { bytes: Uint8Array; type?: string }>();
  async put(key: string, v: Uint8Array | ReadableStream, o?: { httpMetadata?: { contentType?: string }; onlyIf?: Headers }) {
    if (o?.onlyIf?.get("if-none-match") === "*" && this.store.has(key)) return null;
    const bytes = v instanceof Uint8Array ? v : new Uint8Array(await new Response(v).arrayBuffer());
    this.store.set(key, { bytes, type: o?.httpMetadata?.contentType });
    return { key };
  }
  async get(key: string) {
    const f = this.store.get(key);
    return f ? { body: new Response(f.bytes as Uint8Array<ArrayBuffer>).body, size: f.bytes.length, httpMetadata: { contentType: f.type } } : null;
  }
}

export async function makeEnv(over: Partial<Env> = {}): Promise<Env & { r2: FakeR2; db: ReturnType<typeof makeD1> }> {
  const db = makeD1();
  const r2 = new FakeR2();
  return {
    DB: db,
    UPLOADS: r2 as unknown as R2Bucket,
    APPS: JSON.stringify(await makeApps()),
    GITHUB_TOKEN: "ghp_test_not_real",
    GITHUB_WEBHOOK_SECRET: "whsec",
    REPORT_IP_SALT: "salt",
    r2,
    db,
    ...over,
  } as Env & { r2: FakeR2; db: ReturnType<typeof makeD1> };
}

/** GitHub fake: records every call; issue numbers count up from 100. */
export function fakeGitHub(opts: { failIssue?: boolean; unknownLabelsOnce?: boolean } = {}) {
  const calls: Array<{ method: string; url: string; body: any }> = [];
  let n = 100;
  let first422 = opts.unknownLabelsOnce === true;
  const fetchImpl = async (url: string, init?: RequestInit): Promise<Response> => {
    const body = init?.body && typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    calls.push({ method: init?.method ?? "GET", url, body });
    if (/\/issues$/.test(url) && init?.method === "POST") {
      if (opts.failIssue) return new Response("boom", { status: 500 });
      if (first422) { first422 = false; return new Response("{}", { status: 422 }); }
      n++;
      return new Response(JSON.stringify({ number: n, html_url: `https://github.com/${url.split("/repos/")[1]!.split("/issues")[0]}/issues/${n}` }), { status: 201 });
    }
    return new Response("{}", { status: 201 });
  };
  return {
    fetchImpl,
    calls,
    issues: () => calls.filter((c) => /\/issues$/.test(c.url) && c.method === "POST"),
    comments: () => calls.filter((c) => /\/comments$/.test(c.url)),
    labelCalls: () => calls.filter((c) => /\/issues\/\d+\/labels$/.test(c.url)),
  };
}

export const goodBug =
  "The student list page shows an empty table after I click save, expected the new student to appear in the list";
