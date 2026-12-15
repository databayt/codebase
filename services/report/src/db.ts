/** D1 access. Plain parameterised SQL; no ORM. */
import type { DupCandidate } from "./dedup";
import type { Proof } from "./failure";
import { LIMITS } from "./limits";
import type { Bucket, Kind, Status } from "./types";

export interface ReportRow {
  ref: string; app: string; repo: string; tenant: string | null; reporter_id: string | null; reporter_key: string;
  kind: Kind; bucket: Bucket; score: number; title: string; status: Status; issue_number: number | null;
  issue_url: string | null; dedup_of: string | null; category: string | null; route: string | null;
  text_key: string; created_at: number; updated_at: number; payload_json: string;
  topic?: string | null; signature?: string | null; proof?: Proof | null; impact?: string | null; points?: number | null; priority?: string | null;
  verdict?: string | null; decided_by?: string | null; decided_at?: number | null; decision_json?: string | null;
}

export const nowSec = () => Math.floor(Date.now() / 1000);

export async function insertReport(db: D1Database, r: ReportRow): Promise<void> {
  await db
    .prepare(
      `INSERT INTO reports (ref,app,repo,tenant,reporter_id,reporter_key,kind,bucket,score,title,status,issue_number,issue_url,dedup_of,category,route,text_key,created_at,updated_at,payload_json,topic,signature,proof,impact,points,priority)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .bind(r.ref, r.app, r.repo, r.tenant, r.reporter_id, r.reporter_key, r.kind, r.bucket, r.score, r.title, r.status,
      r.issue_number, r.issue_url, r.dedup_of, r.category, r.route, r.text_key, r.created_at, r.updated_at, r.payload_json,
      r.topic ?? null, r.signature ?? null, r.proof ?? null, r.impact ?? null, r.points ?? null, r.priority ?? null)
    .run();
}

export async function insertReject(
  db: D1Database,
  r: { ref: string; app: string; tenant?: string; reporterKey?: string; reason: string; detail?: string; score?: number; payload: unknown },
): Promise<void> {
  await db
    .prepare(`INSERT INTO rejects (ref,app,tenant,reporter_key,reason,detail,score,created_at,payload_json) VALUES (?,?,?,?,?,?,?,?,?)`)
    .bind(r.ref, r.app, r.tenant ?? null, r.reporterKey ?? null, r.reason, r.detail ?? null, r.score ?? null, nowSec(),
      JSON.stringify(r.payload).slice(0, 8000))
    .run();
}

/** Fixed-window counter; returns the count including this hit. */
export async function hit(db: D1Database, key: string, windowSec: number): Promise<number> {
  const w = Math.floor(nowSec() / windowSec);
  const row = await db
    .prepare(`INSERT INTO rate (key,window,count) VALUES (?,?,1) ON CONFLICT(key,window) DO UPDATE SET count = count + 1 RETURNING count`)
    .bind(key, w)
    .first<{ count: number }>();
  return row?.count ?? 1;
}

/** Same reporter, same first-60-chars, inside the window -> the earlier report (idempotent double-click). */
export async function findSelfDuplicate(db: D1Database, reporterKey: string, head: string, windowSec: number): Promise<ReportRow | null> {
  const rows = await db
    .prepare(`SELECT * FROM reports WHERE reporter_key = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 10`)
    .bind(reporterKey, nowSec() - windowSec)
    .all<ReportRow>();
  return rows.results.find((r) => r.text_key.slice(0, 60).toLowerCase() === head.toLowerCase()) ?? null;
}

/** Open, already-filed reports of this app+kind in the last 30 days (the dedup candidate pool). */
export async function dupCandidates(db: D1Database, app: string, kind: Kind, tenant: string | null): Promise<DupCandidate[]> {
  const rows = await db
    .prepare(
      `SELECT ref, issue_number, text_key, route, status, tenant, topic, signature, created_at FROM reports
       WHERE app = ? AND kind = ? AND issue_number IS NOT NULL AND dedup_of IS NULL
         AND status IN ('open','triaged','in-progress') AND created_at >= ?
       ORDER BY created_at DESC LIMIT 100`,
    )
    .bind(app, kind, nowSec() - 30 * 86400)
    .all<{ ref: string; issue_number: number; text_key: string; route: string | null; status: string; tenant: string | null; topic: string | null; signature: string | null; created_at: number }>();
  return rows.results
    // support cases are per school; bugs are product-wide
    .filter((r) => kind !== "support" || (r.tenant ?? null) === (tenant ?? null))
    .map((r) => ({ ref: r.ref, issueNumber: r.issue_number, description: r.text_key, route: r.route, status: r.status, signature: r.signature,
      topic: (r.tenant ?? null) === (tenant ?? null) && r.created_at >= nowSec() - LIMITS.topicWindowSec ? r.topic : null }));
}

export async function addCorroboration(
  db: D1Database, repo: string, issueNumber: number, reporterKey: string, ref: string,
): Promise<number> {
  await db
    .prepare(`INSERT OR IGNORE INTO corroborations (repo,issue_number,reporter_key,ref,created_at) VALUES (?,?,?,?,?)`)
    .bind(repo, issueNumber, reporterKey, ref, nowSec())
    .run();
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM corroborations WHERE repo = ? AND issue_number = ?`)
    .bind(repo, issueNumber)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export async function countCorroborations(db: D1Database, repo: string, issueNumber: number): Promise<number> {
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM corroborations WHERE repo = ? AND issue_number = ?`).bind(repo, issueNumber).first<{ n: number }>();
  return row?.n ?? 0;
}

export async function byRef(db: D1Database, ref: string): Promise<ReportRow | null> {
  return db.prepare(`SELECT * FROM reports WHERE ref = ?`).bind(ref).first<ReportRow>();
}

/** First reports only (a repeat shows as `reporters` on the first one), by last change. */
export async function queue(db: D1Database, after: number, waiting: boolean, limit = 100): Promise<Array<ReportRow & { reporters: number }>> {
  const rows = await db
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM corroborations c WHERE c.repo = r.repo AND c.issue_number = r.issue_number) AS reporters
       FROM reports r WHERE r.dedup_of IS NULL AND r.updated_at > ?${waiting ? " AND r.verdict IS NULL AND r.status IN ('pending','open')" : ""}
       ORDER BY r.updated_at LIMIT ?`,
    )
    .bind(after, limit)
    .all<ReportRow & { reporters: number }>();
  return rows.results;
}

/** Records a decision. The judge ("auto") only decides a report that has no decision: otherwise nothing changes and the answer is false. */
export async function decide(
  db: D1Database, ref: string, d: { verdict: string | null; by: string; proof?: Proof; json: string },
): Promise<boolean> {
  const t = nowSec();
  const res = await db
    .prepare(
      // an undo opens the report again: a take had moved it on, and the judge only looks at open ones
      `UPDATE reports SET verdict = ?, decided_by = ?, decided_at = ?, decision_json = ?, proof = COALESCE(?, proof), updated_at = ?,
         status = CASE WHEN ? = 1 AND status IN ('triaged','in-progress') THEN 'open' ELSE status END
       WHERE ref = ? AND (? <> 'auto' OR verdict IS NULL)`,
    )
    .bind(d.verdict, d.by, t, d.json, d.proof ?? null, t, d.verdict === null ? 1 : 0, ref, d.by)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function setPriorityByIssue(db: D1Database, repo: string, issueNumber: number, points: number, priority: string): Promise<void> {
  await db.prepare(`UPDATE reports SET points = ?, priority = ?, updated_at = ? WHERE repo = ? AND issue_number = ? AND dedup_of IS NULL`)
    .bind(points, priority, nowSec(), repo, issueNumber).run();
}

export async function originalReporterKey(db: D1Database, repo: string, issueNumber: number): Promise<string | null> {
  const row = await db
    .prepare(`SELECT reporter_key FROM reports WHERE repo = ? AND issue_number = ? AND dedup_of IS NULL LIMIT 1`)
    .bind(repo, issueNumber)
    .first<{ reporter_key: string }>();
  return row?.reporter_key ?? null;
}

export async function mine(db: D1Database, app: string, reporterId: string, limit = 50): Promise<ReportRow[]> {
  const rows = await db
    .prepare(`SELECT * FROM reports WHERE app = ? AND reporter_id = ? ORDER BY updated_at DESC LIMIT ?`)
    .bind(app, reporterId, limit)
    .all<ReportRow>();
  return rows.results;
}

export async function reportsByIssue(db: D1Database, repo: string, issueNumber: number): Promise<ReportRow[]> {
  const rows = await db.prepare(`SELECT * FROM reports WHERE repo = ? AND issue_number = ?`).bind(repo, issueNumber).all<ReportRow>();
  return rows.results;
}

export async function setStatusByIssue(db: D1Database, repo: string, issueNumber: number, status: Status): Promise<number> {
  const res = await db
    .prepare(`UPDATE reports SET status = ?, updated_at = ? WHERE repo = ? AND issue_number = ?`)
    .bind(status, nowSec(), repo, issueNumber)
    .run();
  return res.meta?.changes ?? 0;
}

export async function touchByIssue(db: D1Database, repo: string, issueNumber: number): Promise<void> {
  await db.prepare(`UPDATE reports SET updated_at = ? WHERE repo = ? AND issue_number = ?`).bind(nowSec(), repo, issueNumber).run();
}

export async function setBucketByIssue(db: D1Database, repo: string, issueNumber: number, bucket: Bucket): Promise<void> {
  await db.prepare(`UPDATE reports SET bucket = ?, updated_at = ? WHERE repo = ? AND issue_number = ? AND dedup_of IS NULL`)
    .bind(bucket, nowSec(), repo, issueNumber).run();
}

export async function pendingReports(db: D1Database, limit = 20): Promise<ReportRow[]> {
  const rows = await db.prepare(`SELECT * FROM reports WHERE status = 'pending' ORDER BY created_at LIMIT ?`).bind(limit).all<ReportRow>();
  return rows.results;
}

export async function setIssue(db: D1Database, ref: string, issueNumber: number, url: string): Promise<void> {
  await db.prepare(`UPDATE reports SET issue_number = ?, issue_url = ?, status = 'open', updated_at = ? WHERE ref = ?`)
    .bind(issueNumber, url, nowSec(), ref).run();
}
