/** Duplicate detection: word-Jaccard and character-trigram Jaccard over Arabic-normalised text. */
import { normalizeText, tokens } from "./text";

export const SIM_THRESHOLD = 0.8;

/**
 * The reporter's own words inside an issue this service wrote: everything above the first `---` rule.
 * Falls back to the title for issues written by hand.
 */
export function descriptionOf(hit: { title: string; body: string }): string {
  const head = hit.body.split(/\r?\n-{3,}/)[0]?.trim() ?? "";
  return head.length > 0 ? head : hit.title;
}

function wordSet(text: string): Set<string> {
  return new Set(tokens(text, 3));
}

function trigramSet(text: string): Set<string> {
  const s = normalizeText(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const out = new Set<string>();
  for (let i = 0; i + 3 <= s.length; i++) out.add(s.slice(i, i + 3));
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** Word-set Jaccard — fast; catches verbatim re-submissions and minor edits. */
export function jaccardSimilarity(a: string, b: string): number {
  return jaccard(wordSet(a), wordSet(b));
}

export function trigramSimilarity(a: string, b: string): number {
  return jaccard(trigramSet(a), trigramSet(b));
}

/** Best of both: words catch re-ordering, trigrams catch spelling variants (علية/عليه, الحصه/الحصة). */
export function similarity(a: string, b: string): number {
  return Math.max(jaccardSimilarity(a, b), trigramSimilarity(a, b));
}

export interface DupCandidate { ref: string; issueNumber: number | null; description: string; route?: string | null; status: string }

export function findDuplicate(
  description: string,
  route: string | undefined,
  candidates: DupCandidate[],
): { match: DupCandidate; similarity: number } | null {
  let best: { match: DupCandidate; similarity: number } | null = null;
  for (const c of candidates) {
    if (c.issueNumber == null) continue;
    const sim = similarity(description, c.description);
    // same route: the standard bar; a different route must be near-verbatim
    const bar = route && c.route && route !== c.route ? 0.92 : SIM_THRESHOLD;
    if (sim >= bar && (!best || sim > best.similarity)) best = { match: c, similarity: sim };
  }
  return best;
}
