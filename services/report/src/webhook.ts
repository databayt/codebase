/** POST /v1/github/webhook — keeps stored status in step with the issue. */
import * as db from "./db";
import { onIssueEvent, type IssuePayload } from "./issues";
import { nextStatus, type IssueEvent } from "./status";
import { verifyGithubSignature } from "./security";
import type { Env, Status } from "./types";

interface GhPayload {
  action?: string;
  repository?: { full_name?: string };
  issue?: { number?: number; state_reason?: string | null };
  label?: { name?: string };
  comment?: { body?: string; user?: { type?: string; login?: string } };
  sender?: { type?: string };
}

export function eventFrom(event: string, p: GhPayload): IssueEvent | null {
  if (event === "issues") {
    if (p.action === "closed") return { type: "closed", stateReason: p.issue?.state_reason };
    if (p.action === "reopened") return { type: "reopened" };
    if (p.action === "labeled" && p.label?.name) return { type: "labeled", label: p.label.name };
    return null;
  }
  if (event === "issue_comment" && p.action === "created") {
    const body = p.comment?.body ?? "";
    // our own acks/corroboration comments are not a human looking at the issue
    const ours = body.includes("<!-- report-service");
    const bot = p.comment?.user?.type === "Bot" || p.sender?.type === "Bot";
    return { type: "commented", byBot: ours || bot };
  }
  return null;
}

export async function handleWebhook(req: Request, env: Env): Promise<Response> {
  const raw = await req.text();
  const ok = await verifyGithubSignature(env.GITHUB_WEBHOOK_SECRET ?? "", raw, req.headers.get("x-hub-signature-256"));
  if (!ok) return json({ error: "bad signature" }, 401);

  const event = req.headers.get("x-github-event") ?? "";
  if (event === "ping") return json({ ok: true, pong: true });

  let p: GhPayload;
  try { p = JSON.parse(raw) as GhPayload; } catch { return json({ error: "bad json" }, 400); }
  // The issue queue is a second reader of the same event. Its trouble never costs a reporter a status.
  const queued = await onIssueEvent(env, event, p as IssuePayload).catch((e) => (console.error("[issues]", e), null));
  const repo = p.repository?.full_name;
  const number = p.issue?.number;
  const ev = eventFrom(event, p);
  if (!repo || !number || !ev) return json({ ok: true, ignored: !queued, ...(queued ? { queued } : {}) });

  const rows = await db.reportsByIssue(env.DB, repo, number);
  if (rows.length === 0) return json({ ok: true, ignored: !queued, ...(queued ? { queued } : {}) });

  // all rows on one issue (original + corroborators) share its status
  const current = (rows.find((r) => r.dedup_of == null) ?? rows[0]!).status as Status;
  const next = nextStatus(current, ev);
  if (next !== current) await db.setStatusByIssue(env.DB, repo, number, next);
  else await db.touchByIssue(env.DB, repo, number);
  return json({ ok: true, from: current, to: next });
}

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
