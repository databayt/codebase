/** What the app itself saw go wrong. It is the difference between "someone says" and "something failed". */
import type { ReportInput } from "./types";

export type Proof = "none" | "signal" | "reproduced";

/** Browser noise that is not a defect of the page. */
const NOISE = /ResizeObserver loop|Script error\.?$|chrome-extension:|moz-extension:|AbortError|The operation was aborted|Failed to load resource.*favicon|play\(\) (?:request|failed)/i;

export const realErrors = (errors: readonly string[]) => errors.filter((e) => e.trim() && !NOISE.test(e));

/** A 4xx is an ordinary answer (a wrong password, a page that is not theirs); status 0 is usually the person's network. */
const failed = (status: number) => status >= 500;

export function proofOf(input: Pick<ReportInput, "consoleErrors" | "context">): Proof {
  const c = input.context;
  if (c?.digest || c?.failedRequests?.some((r) => failed(r.status)) || realErrors(input.consoleErrors).length > 0) return "signal";
  return "none";
}

/** Ids in a path vary by school and person; the failure behind them does not. */
export const routeShape = (path: string) =>
  path.replace(/^\/(?:ar|en)(?=\/|$)/, "").replace(/\/(?:[a-z0-9]{20,}|\d+|[0-9a-f-]{32,}|\[id\])(?=\/|$)/gi, "/*") || "/";

/** One value per server failure: the error page's digest, else the first 5xx. Two reports that share it are one problem. */
export function signatureOf(input: Pick<ReportInput, "context">): string | undefined {
  const c = input.context;
  if (c?.digest) return `digest:${c.digest}`;
  const r = c?.failedRequests?.find((x) => x.status >= 500);
  return r ? `http:${r.method} ${routeShape(r.path)} ${r.status}` : undefined;
}
