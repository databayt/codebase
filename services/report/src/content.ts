/** Issue title + body. Titles never carry raw gibberish; bodies never carry emails/phones/query strings. */
import { gibberishReason, scrubText, letterRatio } from "./text";
import type { Bucket, Category, Kind, ReportInput, Reporter, ScoringResult, TriageResult } from "./types";

const TITLE_MAX = 70;

function firstSentence(text: string): string {
  const flat = scrubText(text).replace(/\s+/g, " ").trim();
  const m = flat.match(/^(.+?)(?:[.!?؟\n]|$)/u);
  return (m?.[1] ?? flat).trim();
}

function cut(s: string, max: number): string {
  if (s.length <= max) return s;
  const slice = s.slice(0, max - 1);
  const sp = slice.lastIndexOf(" ");
  return (sp > max * 0.5 ? slice.slice(0, sp) : slice).trimEnd() + "…";
}

/**
 * "[kind/category] <cleaned first sentence ≤70>". Support titles are "[topic] …" because kun's support
 * loop reads the topic with /^\[([a-z-]+)\]/ (a "/" would turn every case into topic "other").
 * If the sentence is too short, mostly symbols or keyboard-mash, fall back to "category on route".
 */
export function buildTitle(args: { kind: Kind; category: Category; topic?: string; description: string; route?: string }): string {
  const prefix = args.kind === "support" ? `[${args.topic ?? "other"}]` : `[${args.kind}/${args.category}]`;
  // Support titles never quote the reporter (public repo, names): topic + where it happened.
  if (args.kind === "support") return `${prefix} support case${args.route ? ` on ${args.route}` : ""}`.slice(0, 120);
  const sentence = firstSentence(args.description);
  const ok = sentence.length >= 8 && letterRatio(sentence).letters >= 0.5 && !gibberishReason(sentence);
  const tail = ok ? cut(sentence, TITLE_MAX) : `${args.category} issue${args.route ? ` on ${args.route}` : ""}`;
  return `${prefix} ${tail}`.slice(0, 120);
}

const fence = (s: string) => "```\n" + s.replace(/```/g, "'''") + "\n```";

export interface BodyArgs {
  ref: string;
  app: string;
  kind: Kind;
  topic: string;
  tenantSlug?: string;
  tenantId?: string;
  input: ReportInput;
  reporter: Reporter;
  triage: TriageResult;
  result: ScoringResult;
  bucket: Bucket;
  createdAt: string;
  /** support: SLA tier. */
  tier?: 1 | 2;
}

function reporterLabel(r: Reporter): string {
  if (r.kind === "anonymous") return "anonymous";
  const who = `${r.role} (id:${(r.id ?? "?").slice(0, 8)}…)`;
  return r.isTeam ? `team · ${who}` : who;
}

export function buildBody(a: BodyArgs): string {
  const { input } = a;
  const desc = scrubText(input.description);
  const lines: string[] = [];

  if (a.kind === "support") {
    lines.push(
      "## Task",
      `Resolve a ${a.topic} support case from ${a.app}${a.tenantSlug ? ` (${a.tenantSlug})` : ""}. Reported through the report service, not a code bug until diagnosed.`,
      "",
      "## Context",
      // Issues can be public (databayt/hogwarts) and a scrub cannot catch a child's name, so the
      // reporter's own words stay in the service (D1, by ref); the issue carries topic + context only.
      `The reporter's message is held by the report service under ref \`${a.ref}\` (${desc.length} characters); it is not posted here.`,
      "",
    );
  } else {
    lines.push(desc, "");
  }

  lines.push("---", "", "## Details", "");
  lines.push(`- **Ref**: \`${a.ref}\``);
  lines.push(`- **App**: ${a.app}`);
  if (a.tenantId || a.tenantSlug) lines.push(`- **Tenant**: ${a.tenantSlug ?? a.tenantId}`);
  if (input.route) lines.push(`- **Route**: \`${input.route}\``);
  if (input.pageUrl) lines.push(`- **Page**: \`${input.pageUrl}\``);
  lines.push(`- **Category**: ${input.category}`);
  lines.push(`- **Reporter**: ${reporterLabel(a.reporter)}`);
  lines.push(`- **Time**: ${a.createdAt}`);
  const device = [input.viewport && `viewport ${input.viewport}`, input.dir, input.locale].filter(Boolean).join(" · ");
  if (device) lines.push(`- **Device**: ${device}`);
  if (input.userAgent) lines.push(`- **User agent**: ${scrubText(input.userAgent).slice(0, 200)}`);
  const versions = [input.appVersion && `app ${input.appVersion}`, input.lockVersion && `lock ${input.lockVersion}`].filter(Boolean).join(" · ");
  if (versions) lines.push(`- **Versions**: ${versions}`);
  if (input.screenshotKey) lines.push(`- **Screenshot**: R2 \`${input.screenshotKey}\` (private; open through the report service)`);
  if (input.voiceKey) lines.push(`- **Voice note**: R2 \`${input.voiceKey}\``);

  if (a.kind !== "support") {
    if (input.steps?.trim()) lines.push("", "**Steps to reproduce**:", scrubText(input.steps.trim()));
    if (input.expected?.trim()) lines.push("", "**Expected**:", scrubText(input.expected.trim()));
    if (input.actual?.trim()) lines.push("", "**Actual**:", scrubText(input.actual.trim()));
  }

  if (input.consoleErrors.length > 0) {
    lines.push("", "**Console errors**:", fence(input.consoleErrors.map((e) => scrubText(e)).join("\n")));
  }

  if (a.kind !== "support" && a.bucket === "needs-human") {
    lines.push("", "> Waiting for the human gate: `report` lists this with the other open reports; take it or reject it there.");
  }
  if (a.kind === "support") {
    lines.push(
      "",
      "## Constraints",
      "- Raw messages, names, phones and PINs never go in this thread.",
      "- Production is read-only until Abdout types apply; sending to the school is a human gate.",
      "",
      "## Acceptance criteria",
      "- Root cause stated with evidence.",
      "- A reply draft in the school's language, 600 characters or fewer.",
      "- The answer is recorded in the knowledge base once confirmed.",
    );
  }

  lines.push("", `<!-- report-service ref:${a.ref} -->`);
  if (a.kind === "support") {
    const slug = (a.tenantSlug ?? a.tenantId ?? a.app).toLowerCase().replace(/[^a-z0-9]/g, "") || a.app;
    // loop.mjs pull: /<!-- case:(\S+) -->/ ; id.replaceAll("/","-") ; school = id.split("-")[0]
    lines.push(`<!-- case:${slug}/${a.ref} -->`);
  }
  lines.push(scoreBlock(a));
  return lines.join("\n");
}

export function scoreBlock(a: Pick<BodyArgs, "kind" | "reporter" | "result" | "triage" | "bucket">): string {
  const payload = {
    score: a.result.score,
    bucket: a.bucket,
    team: a.reporter.isTeam,
    reporterKind: a.reporter.kind,
    classification: a.triage.classification,
    kind: a.kind,
    severity: a.triage.severity,
    language: a.triage.language,
    scores: a.result.breakdown,
    rationale: a.triage.rationale,
  };
  return `<!-- score-block\n${JSON.stringify(payload, null, 2)}\n-->`;
}

export function corroborationComment(input: ReportInput, reporter: Reporter, count: number): string {
  return [
    `+1 corroborated by another reporter (${count} independent reporters)`,
    "",
    "<details>",
    "<summary>New report on this issue</summary>",
    "",
    scrubText(input.description),
    "",
    "---",
    `Reporter: ${reporterLabel(reporter)}`,
    "</details>",
    "",
    "<!-- report-service corroboration -->",
  ].join("\n");
}
