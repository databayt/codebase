/** Intake limits — the one place. Clients mirror these (documented in README). */
export const LIMITS = {
  anonymous: { minChars: 30, minTokens: 5 },
  /** Real reports this short exist: "no subjects", "hide job" (hogwarts#121, #242). Gibberish is caught by its own rule. */
  authenticated: { minChars: 6, minTokens: 2 },
  /**
   * Support messages are short by nature ("ما قادر ادخل الحصه") and arrive from people who cannot sign in,
   * i.e. anonymous. They get the lowest floor; captcha still applies.
   */
  support: { minChars: 6, minTokens: 2 },
  maxChars: 2000,
  /** Schema floor: lowest floor of any kind. */
  schemaMinChars: 6,
  consoleErrors: { max: 10, maxChars: 300 },
  rate: {
    reporter: { max: 5, windowSec: 600 },
    tenant: { max: 30, windowSec: 3600 },
  },
  selfDuplicateWindowSec: 60,
  /** A shared-cause support topic at one school inside this window is one case. */
  topicWindowSec: 14 * 86400,
  maxEvidence: 5,
  upload: {
    image: { types: ["image/png", "image/jpeg", "image/webp"], maxBytes: 2 * 1024 * 1024 },
    /** By ticket only (PUT, streamed to R2); the multipart route buffers and stays small. Cloudflare refuses bodies over 100 MB. */
    ticket: {
      types: ["image/png", "image/jpeg", "image/webp", "image/heic", "audio/webm", "audio/mp4", "audio/m4a", "audio/x-m4a", "audio/mpeg", "audio/ogg", "video/mp4", "video/webm", "video/quicktime"],
      maxBytes: { image: 10 * 1024 * 1024, audio: 20 * 1024 * 1024, video: 95 * 1024 * 1024 },
      ttlSec: 900,
    },
    audio: { types: ["audio/webm", "audio/mp4", "audio/m4a", "audio/x-m4a"], maxBytes: 3 * 1024 * 1024 },
  },
} as const;

export function limitsFor(kind: "anonymous" | "authenticated", isSupport: boolean, shortReports = false) {
  if (isSupport) return LIMITS.support;
  if (shortReports) return LIMITS.authenticated;
  return LIMITS[kind];
}
