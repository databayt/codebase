import type { ReportContext } from "./context";

/** Shared types. The wire contract (API v1) is documented in README.md and is additive-only. */

export type Kind = "support" | "bug" | "feature";
export type Category = "visual" | "broken" | "data" | "slow" | "confusing" | "auth" | "i18n" | "other";
export type Severity = "low" | "medium" | "high" | "critical";
export type Language = "ar" | "en" | "mixed" | "other";
export type Bucket = "silent-reject" | "low-confidence" | "needs-human" | "verified-report";
/** open -> triaged -> in-progress -> resolved | closed-not-planned. `pending` = stored, GitHub call not done yet. */
export type Status = "pending" | "open" | "triaged" | "in-progress" | "resolved" | "closed-not-planned";

export interface AppConfig {
  /** sha256 hex of the app key. */
  keyHash: string;
  /** "databayt/hogwarts" — where this app's issues land. */
  repo: string;
  /** Allowed browser Origins: "https://x.com", "https://*.x.com", "http://localhost:*". */
  origins: string[];
  captcha: "required" | "optional";
  teamEmails: string[];
  /** Optional extras (additive). */
  teamDomains?: string[];
  /** Demo schools: anyone can sign in there, so a report from one is not from a real school. (Until 2026-12-15 this made its users team.) */
  teamHosts?: string[];
  /** tenantId -> short slug used in the support case id (`<slug>/<ref>`), e.g. cuid -> "alabidae". */
  tenants?: Record<string, string>;
  /** Support issues go here instead of `repo` when set. */
  supportRepo?: string;
  /** kun login put on support issues as `for:<login>`. */
  supportLogin?: string;
  /** Take short reports from signed-out people too: the signed-in floor, and no drop for a low score. For a private repo with little traffic. */
  shortReports?: boolean;
  /** Public repo => scrub harder (always on today; kept for clarity). */
  publicRepo?: boolean;
}
export type AppsMap = Record<string, AppConfig>;

export interface Env {
  DB: D1Database;
  UPLOADS: R2Bucket;
  APPS: string;
  GITHUB_TOKEN: string;
  GITHUB_WEBHOOK_SECRET?: string;
  REPORT_IP_SALT?: string;
  /** sha256 hex of the judge's key. Unset = the judge's routes do not exist. */
  JUDGE_KEY_HASH?: string;
  /** HMAC secret of the upload tickets. Unset = no tickets. */
  UPLOAD_TICKET_SECRET?: string;
  TURNSTILE_SECRET?: string;
  /** JSON {appId: secret} — wins over TURNSTILE_SECRET. */
  TURNSTILE_SECRETS?: string;
}

export interface Reporter {
  kind: "anonymous" | "authenticated";
  id?: string;
  role: string;
  name?: string;
  /** Never stored or printed; only used for team detection and hashed for dedup identity. */
  email?: string;
  isTeam: boolean;
  ipHash: string;
  emailVerified: boolean;
  accountAgeDays: number;
  priorAccepted?: number;
  priorRejected?: number;
}

/** Normalised report as the pipeline sees it (post-schema). */
export interface ReportInput {
  description: string;
  category: Category;
  pageUrl: string;
  route?: string;
  steps?: string;
  expected?: string;
  actual?: string;
  severityHint?: Severity;
  tenantId?: string;
  locale?: string;
  dir?: "ltr" | "rtl";
  viewport?: string;
  userAgent?: string;
  appVersion?: string;
  lockVersion?: string;
  consoleErrors: string[];
  screenshotKey?: string;
  voiceKey?: string;
  /** Uploads by key, any kind, at most LIMITS.maxEvidence. */
  evidence: string[];
  context?: ReportContext;
  turnstileToken?: string;
}

export interface TriageResult {
  classification: Kind | "spam" | "destructive" | "question";
  severity: Severity;
  qualityScore: number; // 0..100
  clarity: number; // 0..100
  hasRepro: boolean;
  hasExpected: boolean;
  destructiveSignals: string[];
  language: Language;
  rationale: string;
  source: "rules" | "ai";
}

/**
 * Hook for an AI triage later. Subscription-only rule: nothing implements this against a paid API.
 * Return null to fall back to the rule triage.
 */
export type Triager = (
  input: ReportInput,
  ctx: { app: string; kind: Kind; reporter: Reporter },
) => Promise<TriageResult | null>;

export interface ScoringBreakdown { R: number; Q: number; C: number; A: number; P: number }
export interface ScoringResult { score: number; breakdown: ScoringBreakdown; bucket: Bucket }

export type RejectCode =
  | "HF1_too_short" | "HF2_too_long" | "HF3_captcha" | "HF6_few_tokens" | "HF7_gibberish"
  | "HF8_rate_limited" | "HF11_link_spam" | "HF10_banned";
export interface Reject { code: RejectCode; detail: string }

export interface ReportResult {
  ref: string;
  status: "received" | "filed";
  issue?: { number: number; url: string };
}
