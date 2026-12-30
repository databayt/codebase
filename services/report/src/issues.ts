/**
 * The issue queue (databayt/kun): opening an issue is the trigger, not a clock. GitHub's webhook puts it here, a machine that is
 * free holds a request open and gets the next one. Off until the setting `issues` says on, and only for the repos it names.
 *
 *   GET  /v1/issues          {now, config, issues[]}
 *   POST /v1/issues/config   {on, repos[], delay?}                     lead: whose issues run without a yes
 *   POST /v1/issues/next     {by, wait?, repos?}                       the next issue (of these repos), or {issue: null} after `wait` seconds
 *   POST /v1/issues/state    {repo, number, by, state, why?, delay?}   running renews the hold · waiting puts it back · asks | done
 */
import { z } from "zod";
import { nowSec } from "./db";
import type { Env } from "./types";

export const HOLD = 600;
const TRIES = 3;
const DELAY = 300;
const STEP_MS = 4000;
const ORG = "databayt/";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const by = z.string().trim().regex(/^[A-Za-z0-9-]{1,60}$/);
const repo = z.string().regex(/^[\w.-]{1,60}$/);
const bodies = {
  "/v1/issues/config": z.object({ on: z.boolean(), repos: z.array(repo).max(30), delay: z.number().int().min(0).max(86_400).optional(), lead: z.string().regex(/^[A-Za-z0-9-]{1,39}$/) }),
  "/v1/issues/next": z.object({ by, wait: z.number().int().min(0).max(25).optional(), repos: z.array(repo).max(30).optional() }),
  "/v1/issues/state": z.object({ repo, number: z.number().int().positive(), by, state: z.enum(["running", "waiting", "asks", "done"]), why: z.string().max(300).optional(), delay: z.number().int().min(0).max(86_400).optional() }),
} as const;
type Config = z.infer<(typeof bodies)["/v1/issues/config"]>;

export interface IssuePayload {
  action?: string;
  repository?: { full_name?: string };
  issue?: { number?: number; title?: string; body?: string | null; state?: string; pull_request?: unknown; user?: { login?: string; type?: string }; author_association?: string; labels?: { name?: string }[] };
  label?: { name?: string };
  comment?: { body?: string; user?: { login?: string } };
}

const config = async (env: Env): Promise<Config | null> => {
  const r = await env.DB.prepare("SELECT json FROM settings WHERE key = 'issues'").first<{ json: string }>();
  return r ? (JSON.parse(r.json) as Config) : null;
};

/** Work that is not a machine's: a stranger's report, a person's decision, a recurring review, or something another door holds. */
const KEPT = new Set(["report", "needs:human", "needs-human", "needs-owner", "standing", "paused", "epic", "idea", "question", "data:private", "dispatch", "long", "pool", "queue", "auto", "studio", "job-health", "qa-signoff", "in-progress", "status:in-progress", "status:review"]);
const kept = (name = "") => KEPT.has(name) || /^(auto|claimed|queue):/.test(name);

/** Labels a program gives an issue as it opens it. Only read then: the machine that takes an issue adds some of these itself. */
const PROGRAM = new Set(["film", "domains", "config-health", "engine-decision"]);
const byProgram = (name = "") => PROGRAM.has(name) || /^(rate|stage|to|machine):/.test(name);

/** Why this issue does not join the queue, or null. Pure. */
export function refuse(i: NonNullable<IssuePayload["issue"]>): string | null {
  if (i.pull_request) return "a pull request";
  if (i.user?.type === "Bot") return "a bot opened it";
  // the repos are public: a stranger's words never start work
  if (!["OWNER", "MEMBER", "COLLABORATOR"].includes(i.author_association ?? "")) return "not from the team";
  // Every script and session files through ensure.mjs, which leaves this mark. That work is already being done by whoever filed it.
  if (/<!--\s*(?:kun\b|report-service)/i.test(i.body ?? "")) return "written by a script or a session";
  const label = (i.labels ?? []).find((l) => kept(l.name) || byProgram(l.name));
  return label ? `labelled ${label.name}` : null;
}
const priorityOf = (i: NonNullable<IssuePayload["issue"]>) => {
  const p = (i.labels ?? []).map((l) => /^P([0-3])$/.exec(l.name ?? "")?.[1]).find(Boolean);
  return p ? Number(p) : 2;
};

/** One GitHub event -> what it did to the queue, or null when it is none of its business. */
export async function onIssueEvent(env: Env, event: string, p: IssuePayload): Promise<string | null> {
  const full = p.repository?.full_name ?? "";
  const i = p.issue;
  if (!full.startsWith(ORG) || !i?.number || (event !== "issues" && event !== "issue_comment")) return null;
  const c = await config(env);
  const name = full.slice(ORG.length);
  if (!c?.on || !c.repos.includes(name)) return null;
  const now = nowSec();
  const ready = now + (c.delay ?? DELAY);
  const run = async (sql: string, ...a: unknown[]) => ((await env.DB.prepare(sql).bind(...a).run()).meta?.changes ?? 0) > 0;
  const isLead = (login?: string) => login?.toLowerCase() === c.lead.toLowerCase();

  if (event === "issue_comment") {
    if (p.action !== "created" || !isLead(p.comment?.user?.login) || !/^\s*(yes|نعم)\b/iu.test((p.comment?.body ?? "").replace(/^\s*نعم(?!\p{L})/u, "yes"))) return null;
    return (await run("UPDATE issues SET approved = 1, state = 'waiting', why = '', tries = 0, ready_at = ?, updated_at = ? WHERE repo = ? AND number = ? AND approved = 0 AND state IN ('waiting','asks')", now, now, name, i.number)) ? "approved" : null;
  }
  const add = async () => {
    if (refuse(i)) return null;
    return (await run(
      "INSERT INTO issues (repo,number,title,author,approved,state,priority,ready_at,created_at,updated_at) VALUES (?,?,?,?,?,'waiting',?,?,?,?) ON CONFLICT(repo,number) DO NOTHING",
      name, i.number, (i.title ?? "").slice(0, 300), i.user?.login ?? "", isLead(i.user?.login) ? 1 : 0, priorityOf(i), ready, now, now,
    )) ? "queued" : null;
  };
  if (p.action === "opened") return add();
  // Only one a person had closed or kept from here comes back. The accept loop reopens finished work to judge it, which is not a new task.
  if (p.action === "reopened") return (await run("UPDATE issues SET state = 'waiting', why = '', tries = 0, ready_at = ?, updated_at = ? WHERE repo = ? AND number = ? AND state = 'gone'", ready, now, name, i.number)) ? "queued" : null;
  if (p.action === "edited") {
    // A yes covers the words it was given to: an edit by the author of somebody else's issue asks again.
    // An issue that asked for a detail comes back when it is edited; the half minute keeps the machine's own edit from doing that.
    return (await run(
      "UPDATE issues SET title = ?, ready_at = ?, updated_at = ?, approved = ?, why = CASE state WHEN 'asks' THEN '' ELSE why END, tries = CASE state WHEN 'asks' THEN 0 ELSE tries END, state = 'waiting' WHERE repo = ? AND number = ? AND (state = 'waiting' OR (state = 'asks' AND updated_at < ?))",
      (i.title ?? "").slice(0, 300), ready, now, isLead(i.user?.login) ? 1 : 0, name, i.number, now - 30,
    )) ? "waits again" : null;
  }
  if (["closed", "deleted", "transferred"].includes(p.action ?? "") || (p.action === "labeled" && kept(p.label?.name))) {
    // One that asks keeps its place: the machine labels it needs:human itself, and that event can arrive after its answer.
    const why = p.action === "labeled" ? `labelled ${p.label?.name}` : `${p.action}`;
    return (await run("UPDATE issues SET state = 'gone', why = ?, updated_at = ? WHERE repo = ? AND number = ? AND (state = 'waiting' OR (state = 'asks' AND ? = 0))", why, now, name, i.number, p.action === "labeled" ? 1 : 0)) ? "gone" : null;
  }
  return null;
}

interface Row { id: number; repo: string; number: number; title: string; author: string; approved: number; state: string; why: string; priority: number; ready_at: number; by: string | null; until: number | null; tries: number; created_at: number; updated_at: number }
const shown = ({ id: _id, approved, ...r }: Row) => ({ ...r, approved: approved === 1 });

/** `repos`: what this machine has a copy of and may push to. An issue of another repo stays for a machine that can do it. */
async function take(env: Env, who: string, repos?: string[]): Promise<Row | null> {
  if (repos && !repos.length) return null;
  const now = nowSec();
  await env.DB.prepare("UPDATE issues SET state = 'asks', why = 'three machines started it and none finished', updated_at = ? WHERE state = 'running' AND until <= ? AND tries >= ?").bind(now, now, TRIES).run();
  // one statement, so two machines asking at the same moment cannot both be given it
  return env.DB.prepare(
    `UPDATE issues SET state = 'running', why = '', by = ?, until = ?, tries = tries + 1, updated_at = ? WHERE id =
      (SELECT id FROM issues WHERE ((state = 'waiting' AND ready_at <= ?) OR (state = 'running' AND until <= ?))${repos ? ` AND repo IN (${repos.map(() => "?").join(",")})` : ""} ORDER BY priority, created_at, id LIMIT 1) RETURNING *`,
  ).bind(who, now + HOLD, now, now, now, ...(repos ?? [])).first<Row>();
}

/** null = not one of these routes. The caller has checked the key. */
export async function handleIssues(req: Request, env: Env, path: string, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<Response | null> {
  const now = nowSec();
  if (path === "/v1/issues" && req.method === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM issues WHERE state IN ('waiting','running','asks') OR (state = 'done' AND updated_at > ?) ORDER BY CASE state WHEN 'running' THEN 0 WHEN 'asks' THEN 1 WHEN 'waiting' THEN 2 ELSE 3 END, priority, created_at LIMIT 100").bind(now - 7 * 86_400).all<Row>();
    return json({ now, config: await config(env), issues: rows.results.map(shown) });
  }
  if (!(path in bodies) || req.method !== "POST") return null;
  const p = bodies[path as keyof typeof bodies].safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid", issues: p.error.issues.map((i) => i.path.join(".")) }, 422);

  if (path === "/v1/issues/config") {
    await env.DB.prepare("INSERT INTO settings (key,json,updated_at) VALUES ('issues',?,?) ON CONFLICT(key) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at").bind(JSON.stringify(p.data), now).run();
    return json({ config: p.data });
  }
  if (path === "/v1/issues/next") {
    const { by: who, wait = 0, repos } = p.data as z.infer<(typeof bodies)["/v1/issues/next"]>;
    if (!(await config(env))?.on) return json({ issue: null, off: true });
    for (let left = wait * 1000; ; left -= STEP_MS) {
      const row = await take(env, who, repos);
      if (row) return json({ issue: shown(row) });
      if (left <= 0) return json({ issue: null });
      await sleep(Math.min(left, STEP_MS));
    }
  }
  const s = p.data as z.infer<(typeof bodies)["/v1/issues/state"]>;
  // Putting it back is not a failed try: the machine had no room, the issue did nothing wrong.
  const r = await env.DB.prepare(
    "UPDATE issues SET state = ?, why = ?, until = ?, ready_at = ?, tries = CASE ? WHEN 'waiting' THEN max(0, tries - 1) ELSE tries END, updated_at = ? WHERE repo = ? AND number = ? AND state = 'running' AND by = ? RETURNING *",
  ).bind(s.state, s.why ?? "", s.state === "running" ? now + HOLD : null, now + (s.delay ?? 0), s.state, now, s.repo, s.number, s.by).first<Row>();
  return r ? json({ issue: shown(r) }) : json({ error: "not yours" }, 409);
}
