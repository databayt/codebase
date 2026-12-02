/** Cloudflare Turnstile. Per-app secret (TURNSTILE_SECRETS JSON) wins over the shared TURNSTILE_SECRET. */
import type { Env, Reporter } from "./types";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileSecret(env: Pick<Env, "TURNSTILE_SECRET" | "TURNSTILE_SECRETS">, appId: string): string | null {
  if (env.TURNSTILE_SECRETS) {
    try {
      const m = JSON.parse(env.TURNSTILE_SECRETS) as Record<string, string>;
      if (m[appId]) return m[appId]!;
    } catch { /* fall through */ }
  }
  return env.TURNSTILE_SECRET?.trim() || null;
}

/**
 * Verdict: true valid, false invalid, null not enforced.
 *   authenticated            -> null (the app vouches for the reporter)
 *   secret configured        -> verify (policy "optional" + no token -> null, degraded trust)
 *   no secret, "optional"    -> null
 *   no secret, "required"    -> false (fail closed; the reject is stored with HF3 so it is visible in D1)
 */
export async function captchaVerdict(
  env: Pick<Env, "TURNSTILE_SECRET" | "TURNSTILE_SECRETS">,
  appId: string,
  policy: "required" | "optional",
  reporter: Reporter,
  token: string | undefined,
  ip: string,
  fetchImpl: (u: string, i?: RequestInit) => Promise<Response> = (u, i) => fetch(u, i),
): Promise<boolean | null> {
  if (reporter.kind === "authenticated") return null;
  const secret = turnstileSecret(env, appId);
  if (!secret) return policy === "optional" ? null : false;
  if (!token) return policy === "optional" ? null : false;
  try {
    const res = await fetchImpl(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    if (!res.ok) return false;
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}
