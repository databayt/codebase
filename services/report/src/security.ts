/** App-key auth (sha256 of the key, constant-time compare), Origin matching, webhook HMAC. */
import type { AppConfig, AppsMap } from "./types";

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(s: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

export function timingSafeEqual(a: string, b: string): boolean {
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

let cache: { raw: string; apps: AppsMap } | null = null;
export function parseApps(raw: string | undefined): AppsMap {
  if (!raw) return {};
  if (cache?.raw === raw) return cache.apps;
  let apps: AppsMap = {};
  try { apps = JSON.parse(raw) as AppsMap; } catch { apps = {}; }
  cache = { raw, apps };
  return apps;
}

export type AuthResult =
  | { ok: true; appId: string; app: AppConfig }
  | { ok: false; status: 401 | 403; error: string };

export async function authenticate(req: Request, apps: AppsMap): Promise<AuthResult> {
  const appId = req.headers.get("x-app-id")?.trim() ?? "";
  const key = req.headers.get("x-app-key")?.trim() ?? "";
  const app = Object.prototype.hasOwnProperty.call(apps, appId) ? apps[appId] : undefined;
  // hash even when the app is unknown so timing does not reveal which ids exist
  const given = await sha256Hex(key);
  if (!app || !key || !timingSafeEqual(given, (app.keyHash ?? "").toLowerCase())) {
    return { ok: false, status: 401, error: "invalid app credentials" };
  }
  const origin = req.headers.get("origin");
  if (origin && !originAllowed(origin, app.origins)) {
    return { ok: false, status: 403, error: "origin not allowed for this app" };
  }
  return { ok: true, appId, app };
}

/** Entries: exact origin, "https://*.x.com" (also matches x.com), "http://localhost:*" (any port). */
export function originAllowed(origin: string, allowed: readonly string[]): boolean {
  let o: URL;
  try { o = new URL(origin); } catch { return false; }
  return allowed.some((entry) => {
    const m = entry.trim().match(/^(https?):\/\/([^/:]+)(?::(\*|\d+))?$/i);
    if (!m) return false;
    const [, proto, host, port] = m as unknown as [string, string, string, string | undefined];
    if (o.protocol !== `${proto.toLowerCase()}:`) return false;
    const h = host.toLowerCase();
    const hostOk = h.startsWith("*.") ? o.hostname === h.slice(2) || o.hostname.endsWith(h.slice(1)) : o.hostname === h;
    if (!hostOk) return false;
    if (port === "*") return true;
    return (port ?? "") === o.port;
  });
}

export function anyOriginAllowed(origin: string, apps: AppsMap): boolean {
  return Object.values(apps).some((a) => originAllowed(origin, a.origins ?? []));
}

export async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

/** X-Hub-Signature-256: "sha256=<hex hmac of raw body>". */
export async function verifyGithubSignature(secret: string, rawBody: string, header: string | null): Promise<boolean> {
  if (!secret || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = hex(await crypto.subtle.sign("HMAC", key, enc.encode(rawBody)));
  return timingSafeEqual(sig, header.slice(7).toLowerCase());
}

export async function hashIp(ip: string, salt: string): Promise<string> {
  return (await sha256Hex(`${ip}|${salt}`)).slice(0, 16);
}

export function newRef(): string {
  const alphabet = "0123456789abcdefghjkmnpqrstvwxyz"; // crockford, lowercase, no dashes (case ids split on "-")
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return "rp" + [...bytes].map((b) => alphabet[b % 32]).join("");
}
