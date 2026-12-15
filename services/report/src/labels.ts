/**
 * Label taxonomy. SOURCE OF TRUTH for the report lane is kun/src/lib/report/labels.ts (the file the
 * codebase bootstrap script mirrors — scripts/bootstrap-report-labels.sh does not exist yet in
 * databayt/codebase; see README "Open decisions"). Mirrored here verbatim, plus the new
 * kind:/app:/support labels. Creating a missing label self-heals on 422.
 */
import type { Bucket, Kind, Severity } from "./types";

export interface LabelSpec { name: string; color: string; description: string }

export const REPORT_LABELS = {
  report: { name: "report", color: "d93f0b", description: "User-reported issue via Report an Issue dialog" },
  verified: { name: "verified-report", color: "0e8a16", description: "Pre-validated bug, eligible for auto-fix" },
  lowConfidence: { name: "low-confidence", color: "fbca04", description: "Borderline report, not auto-processed" },
  needsHuman: { name: "needs-human", color: "b60205", description: "Requires human triage before auto-fix" },
  corroborated: { name: "corroborated", color: "5319e7", description: "Multiple independent reports on same page" },
  team: { name: "team", color: "0075ca", description: "Reported by a databayt team member" },
  accepted: { name: "accepted", color: "0e8a16", description: "Accepted by a human for the auto-fix lane" },
  cannotReproduce: { name: "cannot-reproduce", color: "e4e669", description: "Could not be reproduced from the report" },
  severityCritical: { name: "severity/critical", color: "b60205", description: "Data loss, security, total outage" },
  severityHigh: { name: "severity/high", color: "d93f0b", description: "Core feature broken for many users" },
  severityMedium: { name: "severity/medium", color: "fbca04", description: "Noticeable bug, workaround exists" },
  severityLow: { name: "severity/low", color: "c2e0c6", description: "Cosmetic, edge case" },
  langAr: { name: "lang/ar", color: "1d76db", description: "Report written in Arabic" },
  langEn: { name: "lang/en", color: "0052cc", description: "Report written in English" },
} as const satisfies Record<string, LabelSpec>;

export const SUPPORT_LABEL = "support";

/** Colour for labels outside the table (kind:*, app:*, tier:*, …) — mirrors loop.mjs ensureLabel colours. */
export function colorFor(name: string): string {
  if (name.startsWith("tier")) return "d93f0b";
  if (name.startsWith("lane")) return "0e8a16";
  if (name.startsWith("stage") || name.startsWith("dept:")) return "1d76db";
  if (name.startsWith("rate:") || name.startsWith("for:")) return name.startsWith("rate:") ? "fbca04" : "0e8a16";
  if (name.startsWith("kind:")) return "5319e7";
  if (name.startsWith("app:")) return "ededed";
  if (name.startsWith("type:")) return "5319e7";
  const priority = { P0: "b60205", P1: "d93f0b", P2: "fbca04", P3: "0e8a16" }[name];
  if (priority) return priority;
  const known = Object.values(REPORT_LABELS).find((l) => l.name === name);
  return known?.color ?? "ededed";
}

export function descriptionFor(name: string): string {
  const known = Object.values(REPORT_LABELS).find((l) => l.name === name);
  return known?.description ?? "databayt-report";
}

const bucketLabel: Record<Exclude<Bucket, "silent-reject">, string> = {
  "verified-report": REPORT_LABELS.verified.name,
  "needs-human": REPORT_LABELS.needsHuman.name,
  "low-confidence": REPORT_LABELS.lowConfidence.name,
};

export const severityLabel = (s: Severity) => `severity/${s}`;

export interface LabelArgs {
  kind: Kind;
  app: string;
  bucket: Exclude<Bucket, "silent-reject">;
  isTeam: boolean;
  severity?: Severity;
  language?: "ar" | "en" | "mixed" | "other";
  /** support only */
  tier?: 1 | 2;
  supportLogin?: string;
  priority?: string;
}

/**
 * Bug / feature: the existing `report` lane (report + bucket + team + severity + lang) + kind:/app:/type:.
 * Support: what `loop.mjs pull` needs — `support` plus its ledger/stage labels — and NOT `report`,
 * so the report skill queue does not fill with desk cases.
 */
export function labelsFor(a: LabelArgs): string[] {
  const out: string[] = [];
  if (a.kind === "support") {
    out.push(SUPPORT_LABEL, "dept:support", "type:ops", "rate:1", `tier:${a.tier ?? 1}`, "stage:triage", "lane:human");
    if (a.supportLogin) out.push(`for:${a.supportLogin}`);
    if (a.isTeam) out.push(REPORT_LABELS.team.name);
  } else {
    out.push(REPORT_LABELS.report.name, bucketLabel[a.bucket]);
    if (a.isTeam) out.push(REPORT_LABELS.team.name);
    if (a.severity) out.push(severityLabel(a.severity));
    out.push(a.kind === "bug" ? "type:bug" : "type:feature");
  }
  if (a.language === "ar") out.push(REPORT_LABELS.langAr.name);
  else if (a.language === "en") out.push(REPORT_LABELS.langEn.name);
  if (a.priority) out.push(a.priority);
  out.push(`kind:${a.kind}`, `app:${a.app}`);
  return [...new Set(out)];
}
