/**
 * The loop on many machines, behind the judge's key like everything in judge.ts. Kun's site lets a signed-in machine reach these
 * without the key, except the config: that is published from the file in databayt/kun.
 *
 *   GET  /v1/loop                  {now, config, paused, work[]}
 *   POST /v1/loop/config           {...}                       the whole config, replaced
 *   POST /v1/loop/pause            {on, by, why?}              "auto" may stop the loop, only a person starts it again
 *   POST /v1/loop/work             {repo, number, ...}         merged into what is there; null removes a field
 *   POST /v1/claims                {key, by, ttl}              409 while another machine holds it; the same one renews
 *   POST /v1/claims/release        {key, by}
 */
import { z } from "zod";
import { nowSec } from "./db";
import type { Env } from "./types";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const login = z.string().trim().regex(/^[A-Za-z0-9-]{1,39}$/);
const repo = z.string().regex(/^[\w.-]{1,60}$/);
const claim = z.object({ key: z.string().regex(/^(?:judge|fix|ship):[\w.#-]{1,80}$/), by: login });
const bodies = {
  "/v1/claims": claim.extend({ ttl: z.number().int().min(30).max(7200) }),
  "/v1/claims/release": claim,
  "/v1/loop/pause": z.object({ on: z.boolean(), by: login, why: z.string().trim().max(300).optional() }),
  "/v1/loop/config": z.record(z.unknown()),
  "/v1/loop/work": z.object({
    repo, number: z.number().int().positive(), ref: z.string().max(20).nullish(), by: login.nullish(),
    stage: z.enum(["investigating", "fixing", "tonight", "shipped", "held", "failed"]).optional(),
    why: z.string().max(500).nullish(), title: z.string().max(300).nullish(), summary: z.string().max(200).nullish(),
    tries: z.number().int().min(0).max(99).nullish(), nights: z.number().int().min(0).max(99).nullish(),
    files: z.array(z.string().max(300)).max(50).nullish(), test: z.string().max(300).nullish(),
    commit: z.string().regex(/^[0-9a-f]{40}$/).nullish(), diffText: z.string().max(60_000).nullish(), startedAt: z.string().max(40).nullish(),
  }),
} as const;

const setting = async (env: Env, key: string) => {
  const r = await env.DB.prepare("SELECT json FROM settings WHERE key = ?").bind(key).first<{ json: string }>();
  return r ? JSON.parse(r.json) : null;
};
const save = (env: Env, key: string, v: unknown) =>
  env.DB.prepare("INSERT INTO settings (key,json,updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at")
    .bind(key, JSON.stringify(v), nowSec()).run();

/** null = not one of these routes. The caller has checked the key. */
export async function handleLoop(req: Request, env: Env, path: string): Promise<Response | null> {
  const now = nowSec();
  if (path === "/v1/loop" && req.method === "GET") {
    const rows = await env.DB.prepare("SELECT json, updated_at FROM work WHERE updated_at > ? ORDER BY updated_at DESC LIMIT 200").bind(now - 60 * 86_400).all<{ json: string; updated_at: number }>();
    const work = rows.results.map((r) => ({ ...JSON.parse(r.json), updatedAt: new Date(r.updated_at * 1000).toISOString() }));
    return json({ now, config: await setting(env, "config"), paused: await setting(env, "paused"), work });
  }
  if (!(path in bodies) || req.method !== "POST") return null;
  const p = bodies[path as keyof typeof bodies].safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid", issues: p.error.issues.map((i) => i.path.join(".")) }, 422);

  if (path === "/v1/claims") {
    const c = p.data as z.infer<(typeof bodies)["/v1/claims"]>;
    // one statement, so two machines asking at the same moment cannot both be told yes
    const r = await env.DB.prepare(
      "INSERT INTO claims (key,by,until) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET by = excluded.by, until = excluded.until WHERE claims.by = excluded.by OR claims.until <= ?",
    ).bind(c.key, c.by, now + c.ttl, now).run();
    const held = await env.DB.prepare("SELECT key, by, until FROM claims WHERE key = ?").bind(c.key).first<{ key: string; by: string; until: number }>();
    return (r.meta?.changes ?? 0) > 0 ? json(held) : json({ error: "claimed", by: held?.by, until: held?.until }, 409);
  }
  if (path === "/v1/claims/release") {
    const c = p.data as z.infer<typeof claim>;
    await env.DB.prepare("DELETE FROM claims WHERE key = ? AND by = ?").bind(c.key, c.by).run();
    return json({ ok: true });
  }
  if (path === "/v1/loop/pause") {
    const v = p.data as z.infer<(typeof bodies)["/v1/loop/pause"]>;
    if (!v.on && v.by === "auto") return json({ error: "only a person resumes" }, 403);
    if (v.on) await save(env, "paused", { by: v.by, why: v.why ?? "", at: new Date(now * 1000).toISOString() });
    else await env.DB.prepare("DELETE FROM settings WHERE key = 'paused'").run();
    return json({ paused: await setting(env, "paused") });
  }
  if (path === "/v1/loop/config") {
    await save(env, "config", p.data);
    return json({ config: p.data });
  }
  const w = p.data as z.infer<(typeof bodies)["/v1/loop/work"]>;
  const old = await env.DB.prepare("SELECT json FROM work WHERE repo = ? AND number = ?").bind(w.repo, w.number).first<{ json: string }>();
  const next = Object.fromEntries(Object.entries({ startedAt: new Date(now * 1000).toISOString(), ...(old ? JSON.parse(old.json) : {}), ...w }).filter(([, v]) => v !== null && v !== undefined));
  await env.DB.prepare("INSERT INTO work (repo,number,json,updated_at) VALUES (?,?,?,?) ON CONFLICT(repo,number) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at")
    .bind(w.repo, w.number, JSON.stringify(next), now).run();
  return json({ ...next, updatedAt: new Date(now * 1000).toISOString() });
}
