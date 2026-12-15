/** Text helpers: Arabic normalisation, tokens, gibberish detection (Latin + Arabic keyboard-mash). */

const DIACRITICS = /[ً-ٰٟـ]/g; // harakat, dagger alef, tatweel
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Fold alef forms, ya/alef-maqsura, ta-marbuta, hamza carriers, diacritics, Arabic digits; lowercase. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .toLowerCase();
}

export function tokens(text: string, minLen = 1): string[] {
  return normalizeText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= minLen);
}

export function uniqueMeaningfulTokens(text: string): number {
  return new Set(tokens(text, 2)).size;
}

export function letterRatio(text: string): { letters: number; nonAlpha: number } {
  const nonSpace = text.replace(/\s/g, "");
  if (nonSpace.length === 0) return { letters: 0, nonAlpha: 1 };
  const letters = nonSpace.match(/\p{L}/gu)?.length ?? 0;
  const digits = nonSpace.match(/\p{N}/gu)?.length ?? 0;
  return { letters: letters / nonSpace.length, nonAlpha: (nonSpace.length - letters - digits) / nonSpace.length };
}

export function detectLanguage(text: string): "ar" | "en" | "mixed" | "other" {
  const ar = text.match(/\p{Script=Arabic}/gu)?.length ?? 0;
  const la = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (ar === 0 && la === 0) return "other";
  if (ar > 0 && la > 0 && Math.min(ar, la) / Math.max(ar, la) > 0.25) return "mixed";
  return ar >= la ? "ar" : "en";
}

// ---- gibberish ----------------------------------------------------------

/** Keyboard rows; any 4 consecutive keys (either direction) in one token = mash. */
const ROWS = [
  "qwertyuiop", "asdfghjkl", "zxcvbnm",
  "ضصثقفغعهخحجد", "شسيبلاتنمكط", "ئءؤرلاىةوزظ", // Arabic layout rows
  "ضصثقفغعهخحجدشسيبلاتنمكطئءؤرلاىةوزظ",
];
const ROW_GRAMS = new Set<string>();
for (const row of ROWS) {
  const chars = [...row];
  for (let i = 0; i + 4 <= chars.length; i++) {
    const g = chars.slice(i, i + 4).join("");
    ROW_GRAMS.add(g);
    ROW_GRAMS.add([...g].reverse().join(""));
  }
}
// Pure-Arabic layout rows contain ا/ي/و/ل pairs that real words use ("يبل", "لات" ...). A 4-gram has to be
// whole-row-consecutive; those are rare in real words, and one hit does not condemn a text (see ratios below).

const LATIN_ALLOW = new Set([
  "html", "css", "http", "https", "www", "pdf", "sql", "json", "xml", "ios", "url", "api", "otp", "pin", "sms",
  "csv", "xlsx", "docx", "wifi", "gmail", "yahoo", "hotmail", "outlook", "chrome", "safari", "firefox", "apk",
]);

function hasRowGram(tok: string): boolean {
  const chars = [...tok];
  for (let i = 0; i + 4 <= chars.length; i++) if (ROW_GRAMS.has(chars.slice(i, i + 4).join(""))) return true;
  return false;
}

function maxRun(tok: string, pred: (c: string) => boolean): number {
  let best = 0, cur = 0;
  for (const c of tok) { cur = pred(c) ? cur + 1 : 0; if (cur > best) best = cur; }
  return best;
}

const isVowel = (c: string) => "aeiouy".includes(c);

export function isImplausibleLatin(tok: string): boolean {
  if (tok.length < 3 || LATIN_ALLOW.has(tok)) return false;
  const vowels = [...tok].filter(isVowel).length;
  const ratio = vowels / tok.length;
  const run = maxRun(tok, (c) => !isVowel(c));
  if (run >= 5) return true;
  if (run >= 4 && ratio < 0.25) return true;
  if (tok.length >= 4 && ratio < 0.15) return true;
  if (/(.{2,3})\1/.test(tok) && ratio < 0.3) return true; // hfhf, hdhd
  return tok.length >= 4 && hasRowGram(tok);
}

export function isImplausibleArabic(tok: string): boolean {
  if (tok.length < 4) return false;
  if (/(.)\1{3,}/u.test(tok)) return true; // ااااا
  if (hasRowGram(tok)) return true;
  // a real word has few distinct letters repeated in a short alternating pattern
  return /(.{2,3})\1{1,}/u.test(tok) && tok.length >= 6 && new Set(tok).size <= 3;
}

/**
 * Returns a reason when the text is keyboard-mash / random letters, else null.
 * Fires when at least half of the word-like tokens (and at least 2) are implausible.
 */
export function gibberishReason(text: string): string | null {
  const toks = tokens(text);
  const latin = toks.filter((t) => /^[a-z]{3,}$/.test(t));
  const arabic = toks.filter((t) => /^\p{Script=Arabic}{4,}$/u.test(t));
  const wordLike = latin.length + arabic.length;
  if (wordLike === 0) return /(.)\1{5,}/u.test(text) ? "repeated character run" : null;

  const bad = latin.filter(isImplausibleLatin).length + arabic.filter(isImplausibleArabic).length;
  if (bad >= 2 && bad / wordLike >= 0.5) return `${bad}/${wordLike} word-like tokens look like keyboard mash`;
  if (bad === 1 && wordLike === 1) return "single token looks like keyboard mash";
  if (/(.)\1{5,}/u.test(text)) return "repeated character run";
  return null;
}

// ---- links / spam --------------------------------------------------------

const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
export function linkSpamReason(text: string, own: (host: string) => boolean = () => false): string | null {
  // "https://x.balqalam.com/ar/live-classes is broken" is the best kind of report, not a link farm
  const urls = (text.match(URL_RE) ?? []).filter((u) => {
    try { return !own(new URL(u.startsWith("www.") ? `https://${u}` : u).hostname); } catch { return true; }
  });
  if (urls.length >= 3) return `${urls.length} links`;
  const urlChars = urls.reduce((n, u) => n + u.length, 0);
  if (urls.length > 0 && urlChars / Math.max(1, text.length) > 0.5) return "mostly a link";
  if (/\b(?:viagra|casino|crypto\s*giveaway|click here to win|whatsapp me)\b|telegram\.me\//i.test(text)) return "spam phrase";
  return null;
}

// ---- scrub (the issue body must not carry PII; hogwarts is a public repo) -----

export function scrubText(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/(?:pin|otp|code|password|passcode|رمز|الرمز|كلمة المرور|كلمة السر|الرقم السري|كود)\D{0,12}(\d{4,8})/giu, (m, d: string) => m.replace(d, "[code]"))
    .replace(/(?:\+|00)?\d[\d\s().-]{7,}\d/g, (m) => (m.replace(/\D/g, "").length >= 7 ? "[phone]" : m))
    .replace(/(\?|#)[^\s)"'`]*/g, (m, c: string, off: number, whole: string) => {
      // drop URL query/fragment only when it sits inside a URL-looking token
      const before = whole.slice(Math.max(0, off - 120), off);
      return /(?:https?:\/\/|www\.)\S*$/i.test(before) ? "" : m;
    });
}

/** A path with no query and no long secret-looking segment (a reset token or a JWT can sit in the path too). */
export function safePath(raw: string): string {
  return raw.split(/[?#]/)[0]!.split("/").map((s) => (s.length > 30 && /\d/.test(s) && !/^[a-z]+(?:-[a-z]+)+$/.test(s) ? "[id]" : s)).join("/");
}

/** origin + path only: tokens in emailed links live in the query string. */
export function sanitizePageUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return `${u.protocol}//${u.host}${safePath(u.pathname)}`;
  } catch {
    return "";
  }
}
