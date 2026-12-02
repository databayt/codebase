/**
 * Pipeline: schema -> reporter(+team) -> kind -> hard filters -> self-duplicate -> rate limit -> captcha
 *   -> dedupe/corroborate -> triage -> score -> bucket -> title/body -> GitHub issue -> store.
 *
 * Contract: the reporter ALWAYS gets a ref, and a reject is never revealed. Every reject is stored
 * (D1 `rejects`) with its reason. A GitHub outage never loses a report: it is stored `pending` and
 * the cron retry files it.
 */
import { classifyKind } from "./classify";
import { buildBody, buildTitle, corroborationComment } from "./content";
import * as db from "./db";
import { findDuplicate } from "./dedup";
import { runPureFilters } from "./filters";
import { addLabels, createIssue, postComment, type FetchLike, type GhCtx } from "./github";
import { LIMITS } from "./limits";
import { captchaVerdict } from "./captcha";
import { labelsFor, REPORT_LABELS } from "./labels";
import { reportBodySchema, toInput, type ReportBody } from "./schema";
import { computeScore } from "./score";
import { hashIp, newRef } from "./security";
import { scrubText } from "./text";
import { ruleTriage } from "./triage";
import type { AppConfig, Bucket, Env, Kind, ReportResult, Reporter, Triager } from "./types";

export interface Deps {
  env: Env;
  fetchImpl?: FetchLike;
  triager?: Triager;
}

export class InvalidBody extends Error {
  constructor(public issues: Array<{ path: string; message: string }>) { super("invalid body"); }
}

function detectTeam(app: AppConfig, r: { email?: string; role?: string; kind: string }, pageUrl: string): boolean {
  if (r.kind !== "authenticated") return false;
  if ((r.role ?? "").toUpperCase() === "DEVELOPER") return true;
  const email = r.email?.trim().toLowerCase();
  if (email) {
    if ((app.teamEmails ?? []).some((e) => e.trim().toLowerCase() === email)) return true;
    if ((app.teamDomains ?? []).some((d) => email.endsWith(d.trim().toLowerCase().replace(/^(?!@)/, "@")))) return true;
  }
  try {
    const host = new URL(pageUrl).hostname.toLowerCase();
    if ((app.teamHosts ?? []).some((h) => h.trim().toLowerCase() === host)) return true;
  } catch { /* no page url */ }
  return false;
}

export async function buildReporter(
  env: Env, app: AppConfig, body: ReportBody, ip: string, pageUrl: string,
): Promise<Reporter> {
  const rep = body.reporter ?? {};
  const authenticated = Boolean(rep.id);
  const ipHash = await hashIp(ip, env.REPORT_IP_SALT ?? "report-default-salt");
  const role = (rep.role ?? (authenticated ? "USER" : "ANON")).trim();
  return {
    kind: authenticated ? "authenticated" : "anonymous",
    id: rep.id,
    role,
    name: rep.name,
    email: rep.email,
    isTeam: detectTeam(app, { email: rep.email, role, kind: authenticated ? "authenticated" : "anonymous" }, pageUrl),
    ipHash,
    emailVerified: Boolean(rep.email),
    accountAgeDays: 30,
  };
}

const identityOf = (r: Reporter) => (r.kind === "authenticated" ? `user:${r.id}` : `ip:${r.ipHash}`);

function tenantSlug(app: AppConfig, tenantId?: string): string | undefined {
  if (!tenantId) return undefined;
  return app.tenants?.[tenantId] ?? undefined;
}

function isProdHost(pageUrl: string, app: AppConfig): boolean {
  try {
    const u = new URL(pageUrl);
    if (/^(localhost|127\.|::1)/i.test(u.hostname)) return false;
    return (app.origins ?? []).some((o) => {
      try {
        const host = new URL(o.replace("*.", "x.").replace(":*", "")).hostname;
        return o.includes("*.") ? u.hostname.endsWith(host.slice(1)) || u.hostname === host.slice(2) : u.hostname === host;
      } catch { return false; }
    });
  } catch { return false; }
}

function ghCtx(deps: Deps): GhCtx {
  return { token: (deps.env.GITHUB_TOKEN ?? "").trim(), fetchImpl: deps.fetchImpl };
}

export function parseBody(raw: unknown): ReportBody {
  const parsed = reportBodySchema.safeParse(raw);
  if (!parsed.success) {
    throw new InvalidBody(parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  }
  return parsed.data;
}

export async function runReport(
  deps: Deps,
  appId: string,
  app: AppConfig,
  raw: unknown,
  ip = "0.0.0.0",
): Promise<ReportResult> {
  const body = parseBody(raw); // throws InvalidBody -> 422 (a contract error, not a spam verdict)
  const input = toInput(body);
  const ref = newRef();
  const reporter = await buildReporter(deps.env, app, body, ip, input.pageUrl);
  const identity = identityOf(reporter);
  const tenantId = input.tenantId;
  const slug = tenantSlug(app, tenantId);
  const D = deps.env.DB;

  const reject = async (reason: string, detail?: string, score?: number): Promise<ReportResult> => {
    await db.insertReject(D, {
      ref, app: appId, tenant: tenantId, reporterKey: identity, reason, detail, score,
      payload: { description: scrubText(input.description), category: input.category, route: input.route, kind: kind },
    }).catch((e) => console.error("[report] reject store failed", e));
    return { ref, status: "received" };
  };

  // kind first: support messages get lower floors than bugs
  const cls = classifyKind(input.description, input.category);
  const kind: Kind = cls.kind;

  const pure = runPureFilters(input.description, reporter, kind === "support");
  if (pure) return reject(pure.code, pure.detail);

  // double-click / retry: hand back the first ref instead of a second issue
  const head = scrubText(input.description).trim().slice(0, 60);
  const self = await db.findSelfDuplicate(D, identity, head, LIMITS.selfDuplicateWindowSec);
  if (self) return resultOf(self.ref, self.issue_number, self.issue_url, self.bucket);

  // rate limit: per reporter, then per app+tenant
  const perReporter = await db.hit(D, `r:${appId}:${identity}`, LIMITS.rate.reporter.windowSec);
  if (perReporter > LIMITS.rate.reporter.max) return reject("HF8_rate_limited", `reporter ${perReporter}/${LIMITS.rate.reporter.max}`);
  const perTenant = await db.hit(D, `t:${appId}:${tenantId ?? "-"}`, LIMITS.rate.tenant.windowSec);
  if (perTenant > LIMITS.rate.tenant.max) return reject("HF8_rate_limited", `tenant ${perTenant}/${LIMITS.rate.tenant.max}`);

  // captcha per app policy
  const verdict = await captchaVerdict(deps.env, appId, app.captcha, reporter, input.turnstileToken, ip, deps.fetchImpl);
  if (verdict === false) return reject("HF3_captcha", `policy=${app.captcha}`);

  const repo = kind === "support" && app.supportRepo ? app.supportRepo : app.repo;
  const gh = ghCtx(deps);
  const scrubbedText = scrubText(input.description).replace(/\s+/g, " ").trim();

  // dedupe + corroboration
  const candidates = await db.dupCandidates(D, appId, kind, tenantId ?? null);
  const dup = findDuplicate(scrubbedText, input.route, candidates);
  if (dup && dup.match.issueNumber != null) {
    return corroborate(deps, { appId, app, repo, ref, reporter, identity, input, kind, scrubbedText, dup: dup.match, tenantId });
  }

  // triage (rules by default; AI hook slots in here) -> score
  const triager = deps.triager ?? ruleTriage;
  const triage = (await triager(input, { app: appId, kind, reporter }).catch(() => null)) ?? (await ruleTriage(input, { app: appId, kind, reporter }))!;
  const result = computeScore(input, {
    reporter, triage, corroborationCount: 0, ipDailyNoise: 0, hostIsProd: isProdHost(input.pageUrl, app), kind,
  });

  if (result.bucket === "silent-reject") return reject("score<30", `score ${result.score}`, result.score);
  const bucket = result.bucket as Exclude<Bucket, "silent-reject">;

  const title = buildTitle({ kind, category: input.category, topic: cls.topic, description: input.description, route: input.route });
  const tier: 1 | 2 = ["login", "mic-camera", "live-class", "accounts"].includes(cls.topic) ? 2 : 1;
  const createdAt = new Date().toISOString();
  const issueBody = buildBody({ ref, app: appId, kind, topic: cls.topic, tenantSlug: slug, tenantId, input, reporter, triage, result, bucket, createdAt, tier });
  const labels = labelsFor({
    kind, app: appId, bucket, isTeam: reporter.isTeam, severity: triage.severity, language: triage.language, tier, supportLogin: app.supportLogin,
  });

  const t = db.nowSec();
  const base: db.ReportRow = {
    ref, app: appId, repo, tenant: tenantId ?? null, reporter_id: reporter.id ?? null, reporter_key: identity, kind, bucket,
    score: result.score, title, status: "pending", issue_number: null, issue_url: null, dedup_of: null,
    category: input.category, route: input.route ?? null, text_key: scrubbedText.slice(0, 600),
    created_at: t, updated_at: t,
    payload_json: JSON.stringify({
      ...input, description: scrubbedText, steps: input.steps && scrubText(input.steps), expected: input.expected && scrubText(input.expected),
      actual: input.actual && scrubText(input.actual), consoleErrors: input.consoleErrors.map(scrubText), turnstileToken: undefined,
      labels, issueBody, topic: cls.topic, reporterRole: reporter.role, isTeam: reporter.isTeam,
    }).slice(0, 60000),
  };
  await db.insertReport(D, base);

  try {
    const issue = await createIssue(gh, { repo, title, body: issueBody, labels });
    await db.setIssue(D, ref, issue.number, issue.url);
    if (bucket === "verified-report" && kind !== "support") {
      await postComment(gh, repo, issue.number, "Received. This report passed automated triage and is queued for fix.<!-- report-service ack -->").catch(() => {});
    }
    return resultOf(ref, issue.number, issue.url, bucket);
  } catch (err) {
    console.error("[report] createIssue failed; stored as pending", err);
    return { ref, status: "received" };
  }
}

/** low-confidence stays "received" so a prober cannot tell it from a reject; the rest is "filed". */
function resultOf(ref: string, issueNumber: number | null, url: string | null, bucket: string): ReportResult {
  if (issueNumber != null && url && bucket !== "low-confidence") return { ref, status: "filed", issue: { number: issueNumber, url } };
  return { ref, status: "received" };
}

async function corroborate(
  deps: Deps,
  a: {
    appId: string; app: AppConfig; repo: string; ref: string; reporter: Reporter; identity: string;
    input: ReturnType<typeof toInput>; kind: Kind; scrubbedText: string; dup: { ref: string; issueNumber: number | null }; tenantId?: string;
  },
): Promise<ReportResult> {
  const D = deps.env.DB;
  const issueNumber = a.dup.issueNumber!;
  const original = await db.originalReporterKey(D, a.repo, issueNumber);
  if (original) await db.addCorroboration(D, a.repo, issueNumber, original, a.dup.ref);
  const count = await db.addCorroboration(D, a.repo, issueNumber, a.identity, a.ref);

  const t = db.nowSec();
  const existing = (await db.reportsByIssue(D, a.repo, issueNumber)).find((r) => r.dedup_of == null);
  await db.insertReport(D, {
    ref: a.ref, app: a.appId, repo: a.repo, tenant: a.tenantId ?? null, reporter_id: a.reporter.id ?? null, reporter_key: a.identity,
    kind: a.kind, bucket: existing?.bucket ?? "needs-human", score: existing?.score ?? 0, title: existing?.title ?? "",
    status: existing?.status ?? "open", issue_number: issueNumber, issue_url: existing?.issue_url ?? null, dedup_of: a.dup.ref,
    category: a.input.category, route: a.input.route ?? null, text_key: a.scrubbedText.slice(0, 600), created_at: t, updated_at: t,
    payload_json: JSON.stringify({ description: a.scrubbedText, route: a.input.route, corroborates: a.dup.ref }),
  });

  const gh = ghCtx(deps);
  await postComment(gh, a.repo, issueNumber, corroborationComment(a.input, a.reporter, count)).catch(() => {});
  // 3 independent reporters: the original + 2 more -> verified (bug lane only; a support case stays a desk case)
  if (count >= 3 && a.kind !== "support") {
    await addLabels(gh, a.repo, issueNumber, [REPORT_LABELS.verified.name, REPORT_LABELS.corroborated.name]).catch(() => {});
    await db.setBucketByIssue(D, a.repo, issueNumber, "verified-report");
  } else if (count >= 2) {
    await addLabels(gh, a.repo, issueNumber, [REPORT_LABELS.corroborated.name]).catch(() => {});
  }
  return resultOf(a.ref, issueNumber, existing?.issue_url ?? null, existing?.bucket ?? "needs-human");
}

/** Cron: file reports whose GitHub call failed. */
export async function retryPending(deps: Deps): Promise<number> {
  const rows = await db.pendingReports(deps.env.DB);
  let filed = 0;
  for (const r of rows) {
    try {
      const p = JSON.parse(r.payload_json) as { labels?: string[]; issueBody?: string };
      if (!p.labels || !p.issueBody) continue;
      const issue = await createIssue(ghCtx(deps), { repo: r.repo, title: r.title, body: p.issueBody, labels: p.labels });
      await db.setIssue(deps.env.DB, r.ref, issue.number, issue.url);
      filed++;
    } catch (e) {
      console.warn("[report] retry failed", r.ref, e);
    }
  }
  return filed;
}
