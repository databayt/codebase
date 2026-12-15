import { z } from "zod";
import { contextSchema } from "./context";
import { LIMITS } from "./limits";
import { safePath, sanitizePageUrl } from "./text";
import type { ReportInput } from "./types";

export const CATEGORIES = ["visual", "broken", "data", "slow", "confusing", "auth", "i18n", "other"] as const;

/** Optional fields never lose a report: a malformed optional value is dropped, not an error. */
const opt = <T extends z.ZodTypeAny>(s: T) => s.optional().catch(undefined);
const str = (max: number) => z.string().trim().max(max);

export const reporterSchema = z
  .object({
    id: opt(str(128)),
    email: opt(str(254)),
    role: opt(str(40)),
    name: opt(str(120)),
  })
  .partial();

export const reportBodySchema = z.object({
  description: z.string().trim().min(LIMITS.schemaMinChars, "description too short").max(LIMITS.maxChars + 500),
  category: z.enum(CATEGORIES).catch("other").default("other"),
  pageUrl: z.string().trim().max(2048).default(""),
  route: opt(str(300)),
  steps: opt(str(1000)),
  expected: opt(str(500)),
  actual: opt(str(500)),
  severityHint: opt(z.enum(["low", "medium", "high", "critical"])),
  tenantId: opt(str(128)),
  reporter: reporterSchema.optional().catch(undefined),
  locale: opt(str(20)),
  dir: opt(z.enum(["ltr", "rtl"])),
  viewport: opt(z.string().regex(/^\d{2,5}x\d{2,5}$/)),
  userAgent: opt(str(500)),
  appVersion: opt(str(60)),
  lockVersion: opt(str(60)),
  consoleErrors: z
    .array(z.string())
    .catch([])
    .default([])
    .transform((a) => a.slice(0, LIMITS.consoleErrors.max).map((s) => s.slice(0, LIMITS.consoleErrors.maxChars))),
  screenshotKey: opt(str(300)),
  voiceKey: opt(str(300)),
  evidence: z.array(str(300)).catch([]).default([]).transform((a) => a.slice(0, LIMITS.maxEvidence)),
  context: opt(contextSchema),
  turnstileToken: opt(str(2048)),
});

export type ReportBody = z.infer<typeof reportBodySchema>;

export function toInput(body: ReportBody): ReportInput {
  const pageUrl = sanitizePageUrl(body.pageUrl);
  let route = body.route;
  if (!route && pageUrl) {
    try { route = new URL(pageUrl).pathname; } catch { /* ignore */ }
  }
  if (route) route = safePath(route);
  return {
    description: body.description,
    category: body.category,
    pageUrl,
    route,
    steps: body.steps,
    expected: body.expected,
    actual: body.actual,
    severityHint: body.severityHint,
    tenantId: body.tenantId,
    locale: body.locale,
    dir: body.dir,
    viewport: body.viewport,
    userAgent: body.userAgent,
    appVersion: body.appVersion,
    lockVersion: body.lockVersion,
    consoleErrors: body.consoleErrors,
    screenshotKey: body.screenshotKey,
    voiceKey: body.voiceKey,
    evidence: body.evidence,
    context: body.context,
    turnstileToken: body.turnstileToken,
  };
}
