/** databayt-report — Worker entry. API v1 is additive-only (see README.md). */
import { InvalidBody, retryPending, runReport } from "./pipeline";
import * as db from "./db";
import { anyOriginAllowed, authenticate, originAllowed, parseApps } from "./security";
import { handleJudge } from "./judge";
import { issueTicket, putWithTicket } from "./ticket";
import { handleUpload, ownsKey } from "./uploads";
import { handleWebhook } from "./webhook";
import type { Env } from "./types";

const CORS_HEADERS = "content-type, x-app-id, x-app-key";

function cors(req: Request, env: Env, appId?: string): Record<string, string> {
  const origin = req.headers.get("origin");
  if (!origin) return {};
  const apps = parseApps(env.APPS);
  const allowed = appId ? originAllowed(origin, apps[appId]?.origins ?? []) : anyOriginAllowed(origin, apps);
  if (!allowed) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-headers": CORS_HEADERS,
    "access-control-allow-methods": "GET, POST, PUT, OPTIONS",
    "access-control-max-age": "86400",
    vary: "origin",
  };
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...extra } });
}

export default {
  async fetch(req: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    void ctx;
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req, env) });
    if (path === "/" || path === "/healthz") return json({ service: "databayt-report", api: "v1", ok: true });

    // GitHub signs its own calls; no app key.
    if (path === "/v1/github/webhook" && req.method === "POST") return handleWebhook(req, env);

    const put = path.match(/^\/v1\/uploads\/put\/(uploads\/[\w-]+\/\d{8}\/[0-9a-f]{24}\.\w{2,4})$/);
    if (put && req.method === "PUT") {
      const res = await putWithTicket(req, env, put[1]!, url.searchParams);
      for (const [k, v] of Object.entries(cors(req, env))) res.headers.set(k, v);
      return res;
    }
    const judged = path === "/v1/reports/mine" ? null : await handleJudge(req, env, url, path);
    if (judged) return judged;

    if (!path.startsWith("/v1/")) return json({ error: "not found" }, 404);

    const apps = parseApps(env.APPS);
    const auth = await authenticate(req, apps);
    if (!auth.ok) return json({ error: auth.error }, auth.status);
    const h = cors(req, env, auth.appId);

    try {
      if (path === "/v1/reports" && req.method === "POST") {
        let raw: unknown;
        try { raw = await req.json(); } catch { return json({ error: "invalid json" }, 400, h); }
        const r = raw as { screenshotKey?: string; voiceKey?: string; evidence?: unknown };
        const evidence = Array.isArray(r?.evidence) ? r.evidence.filter((k): k is string => typeof k === "string") : [];
        if (!ownsKey(auth.appId, r?.screenshotKey) || !ownsKey(auth.appId, r?.voiceKey) || !evidence.every((k) => ownsKey(auth.appId, k))) {
          return json({ error: "unknown upload key" }, 400, h);
        }
        // The caller holds the app key, so it is the app's server: cf-connecting-ip is that server, and every visitor of the
        // app would share one rate limit. The visitor is the address the server forwards.
        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("cf-connecting-ip") || "0.0.0.0";
        const result = await runReport({ env }, auth.appId, auth.app, raw, ip);
        return json(result, 200, h);
      }

      if (path === "/v1/uploads/ticket" && req.method === "POST") {
        const res = await issueTicket(req, env, auth.appId, url.origin);
        for (const [k, v] of Object.entries(h)) res.headers.set(k, v);
        return res;
      }

      if (path === "/v1/uploads" && req.method === "POST") {
        const res = await handleUpload(req, env, auth.appId);
        for (const [k, v] of Object.entries(h)) res.headers.set(k, v);
        return res;
      }

      if (path === "/v1/reports/mine" && req.method === "GET") {
        const reporter = url.searchParams.get("reporter")?.trim();
        if (!reporter) return json({ error: "reporter required" }, 400, h);
        const rows = await db.mine(env.DB, auth.appId, reporter);
        return json(
          {
            reports: rows.map((r) => ({
              ref: r.ref,
              title: r.title,
              status: r.status === "pending" ? "open" : r.status,
              kind: r.kind,
              updatedAt: new Date(r.updated_at * 1000).toISOString(),
              ...(r.issue_url && r.bucket !== "low-confidence" ? { issueUrl: r.issue_url } : {}),
            })),
          },
          200,
          h,
        );
      }

      return json({ error: "not found" }, 404, h);
    } catch (err) {
      if (err instanceof InvalidBody) return json({ error: "invalid", issues: err.issues }, 422, h);
      console.error("[report] unhandled", err);
      return json({ error: "internal" }, 500, h);
    }
  },

  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await retryPending({ env });
  },
} satisfies ExportedHandler<Env>;
