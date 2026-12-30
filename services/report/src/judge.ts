/**
 * The judge's routes: private, one key, never from a browser (no CORS). Kun's machine reads the queue, opens a report with the
 * person's words and evidence, and records what was decided. The service stores the decision; the machine edits the issue.
 *
 *   GET  /v1/queue?after=<unix>&waiting=1   reports by last change, oldest first (waiting = not decided yet)
 *   GET  /v1/reports/:ref                   everything about one report
 *   GET  /v1/reports/:ref/evidence/:n       the n-th file
 *   POST /v1/reports/:ref/decision          {verdict, by, kind?, confidence?, proof?, reasonEn?, reasonAr?}
 */
import { z } from "zod";
import * as db from "./db";
import { handleIssues } from "./issues";
import { handleLoop } from "./loop";
import { sha256Hex, timingSafeEqual } from "./security";
import { scrubText } from "./text";
import type { Env } from "./types";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const decisionSchema = z.object({
  /** `undo` clears the decision: the report waits for the judge again. */
  verdict: z.enum(["reject", "support", "take", "hold", "undo"]),
  /** "auto" or the login of the person who decided. */
  by: z.string().trim().regex(/^[A-Za-z0-9-]{1,39}$/),
  kind: z.enum(["bug", "support", "feature", "question", "spam", "destructive", "unclear"]).optional(),
  confidence: z.number().int().min(0).max(10).optional(),
  proof: z.enum(["none", "signal", "reproduced"]).optional(),
  reasonEn: z.string().trim().max(500).optional(),
  reasonAr: z.string().trim().max(500).optional(),
});

type Payload = Record<string, unknown> & { screenshotKey?: string; voiceKey?: string; evidence?: string[] };
const payloadOf = (r: db.ReportRow): Payload => { try { return JSON.parse(r.payload_json) as Payload; } catch { return {}; } };
const keysOf = (p: Payload): string[] => [...new Set([p.screenshotKey, p.voiceKey, ...(p.evidence ?? [])].filter((k): k is string => Boolean(k)))];
const iso = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null);

function summary(r: db.ReportRow, reporters: number) {
  const p = payloadOf(r);
  return {
    ref: r.ref, app: r.app, repo: r.repo, issue: r.issue_number, url: r.issue_url, tenant: p.tenantSlug ?? r.tenant, title: r.title,
    kind: r.kind, topic: r.topic, proof: r.proof ?? "none", impact: r.impact, points: r.points ?? 0, priority: r.priority ?? "P2", reporters,
    status: r.status, role: p.reporterRole ?? null, team: p.isTeam === true, anonymous: r.reporter_id == null, gibberish: p.gibberish === true,
    description: p.description ?? r.text_key, page: p.pageUrl || null, route: r.route, evidence: keysOf(p).length,
    verdict: r.verdict, decidedBy: r.decided_by, decidedAt: iso(r.decided_at), decision: r.decision_json ? JSON.parse(r.decision_json) : null,
    createdAt: iso(r.created_at), updatedAt: r.updated_at,
  };
}

async function one(env: Env, ref: string) {
  const r = await db.byRef(env.DB, ref);
  return r && { row: r, reporters: r.issue_number ? Math.max(1, await db.countCorroborations(env.DB, r.repo, r.issue_number)) : 1 };
}

/** null = not a judge route, so the caller goes on. */
export async function handleJudge(req: Request, env: Env, url: URL, path: string): Promise<Response | null> {
  const loop = /^\/v1\/(?:loop|claims|issues)(?:\/|$)/.test(path);
  const m = path.match(/^\/v1\/(?:(queue)|reports\/(rp[0-9a-z]{10})(?:\/(decision)|\/evidence\/(\d))?)$/);
  if (!m && !loop) return null;
  const given = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? "";
  const ok = timingSafeEqual(await sha256Hex(given), (env.JUDGE_KEY_HASH ?? "").toLowerCase());
  if (!env.JUDGE_KEY_HASH || !given || !ok) return json({ error: "invalid judge credentials" }, 401);

  if (!m) return (await handleLoop(req, env, path)) ?? (await handleIssues(req, env, path)) ?? json({ error: "not found" }, 404);

  const [, queue, ref, decision, nth] = m;
  if (queue && req.method === "GET") {
    const after = Math.max(0, Number(url.searchParams.get("after")) || 0);
    const rows = await db.queue(env.DB, after, url.searchParams.get("waiting") === "1");
    return json({ now: db.nowSec(), reports: rows.map((r) => summary(r, Math.max(1, r.reporters))) });
  }
  const found = ref ? await one(env, ref) : null;
  if (!found) return json({ error: "not found" }, 404);

  if (decision && req.method === "POST") {
    const d = decisionSchema.safeParse(await req.json().catch(() => null));
    if (!d.success) return json({ error: "invalid", issues: d.error.issues.map((i) => i.path.join(".")) }, 422);
    const { verdict, by, proof, ...why } = d.data;
    // the judge decides a report once: a person's decision stands, and of two machines the first one wins
    const changed = await db.decide(env.DB, ref!, {
      verdict: verdict === "undo" ? null : verdict, by, proof, json: JSON.stringify({ ...why, reasonEn: scrubText(why.reasonEn ?? ""), reasonAr: scrubText(why.reasonAr ?? "") }),
    });
    if (!changed) return json({ error: "already decided" }, 409);
    const now = (await one(env, ref!))!;
    return json(summary(now.row, now.reporters));
  }
  if (req.method !== "GET") return json({ error: "not found" }, 404);

  const p = payloadOf(found.row);
  if (nth !== undefined) {
    const key = keysOf(p)[Number(nth)];
    const file = key ? await env.UPLOADS.get(key) : null;
    if (!file) return json({ error: "not found" }, 404);
    return new Response(file.body, {
      headers: { "content-type": file.httpMetadata?.contentType ?? "application/octet-stream", "content-length": String(file.size), "x-content-type-options": "nosniff", "cache-control": "no-store" },
    });
  }
  const { labels: _l, issueBody: _b, ...input } = p;
  return json({ ...summary(found.row, found.reporters), input, files: keysOf(p).map((k) => k.split("/").pop()) });
}
