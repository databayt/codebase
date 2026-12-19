/**
 * Hard filters — free, no I/O. Hosts are deliberately NOT a filter: a host allowlist silently dropped
 * every report from the live product for five days in 2026-09. A foreign page host only lowers the
 * context score (see score.ts); the request-level Origin check is the access control.
 */
import { limitsFor, LIMITS } from "./limits";
import { gibberishReason, letterRatio, linkSpamReason, uniqueMeaningfulTokens } from "./text";
import type { Reject, Reporter } from "./types";

export function runPureFilters(description: string, reporter: Reporter, isSupport: boolean, own?: (host: string) => boolean, shortReports = false): Reject | null {
  const lim = limitsFor(reporter.kind, isSupport, shortReports);
  const text = description.trim();

  if (text.length < lim.minChars) {
    return { code: "HF1_too_short", detail: `${text.length} chars; minimum ${lim.minChars} (${isSupport ? "support" : reporter.kind}).` };
  }
  if (description.length > LIMITS.maxChars) {
    return { code: "HF2_too_long", detail: `${description.length} chars; maximum ${LIMITS.maxChars}.` };
  }
  const tok = uniqueMeaningfulTokens(text);
  if (tok < lim.minTokens) {
    return { code: "HF6_few_tokens", detail: `${tok} unique tokens; minimum ${lim.minTokens}.` };
  }
  const ratio = letterRatio(text);
  if (ratio.letters < 0.4 || ratio.nonAlpha > 0.7) {
    return { code: "HF7_gibberish", detail: `letters=${ratio.letters.toFixed(2)} nonAlpha=${ratio.nonAlpha.toFixed(2)}` };
  }
  const g = gibberishReason(text);
  if (g) return { code: "HF7_gibberish", detail: g };
  const spam = linkSpamReason(text, own);
  if (spam) return { code: "HF11_link_spam", detail: spam };
  return null;
}
