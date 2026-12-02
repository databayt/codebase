/** Intake limits — the one place. Clients mirror these (documented in README). */
export const LIMITS = {
  anonymous: { minChars: 30, minTokens: 5 },
  authenticated: { minChars: 10, minTokens: 3 },
  /**
   * Support messages are short by nature ("ما قادر ادخل الحصه") and arrive from people who cannot sign in,
   * i.e. anonymous. They get the lowest floor; captcha still applies.
   */
  support: { minChars: 10, minTokens: 3 },
  maxChars: 2000,
  /** Schema floor: lowest floor of any kind. */
  schemaMinChars: 10,
  consoleErrors: { max: 10, maxChars: 300 },
  rate: {
    reporter: { max: 5, windowSec: 600 },
    tenant: { max: 30, windowSec: 3600 },
  },
  selfDuplicateWindowSec: 60,
  upload: {
    image: { types: ["image/png", "image/jpeg", "image/webp"], maxBytes: 2 * 1024 * 1024 },
    audio: { types: ["audio/webm", "audio/mp4", "audio/m4a", "audio/x-m4a"], maxBytes: 3 * 1024 * 1024 },
  },
} as const;

export function limitsFor(kind: "anonymous" | "authenticated", isSupport: boolean) {
  if (isSupport) return LIMITS.support;
  return LIMITS[kind];
}
