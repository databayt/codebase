/**
 * Upload tickets. The app's server asks for one (POST /v1/uploads/ticket, app key) and hands the URL to its client, which
 * PUTs the file straight here. The same shape as an S3 presign, so a client that had one does not change.
 * The body streams to R2: nothing is held in memory, so a screen recording fits.
 */
import { LIMITS } from "./limits";
import { hmacHex, timingSafeEqual } from "./security";
import type { Env } from "./types";

const EXT: Record<string, string> = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/heic": "heic", "audio/webm": "webm", "audio/mp4": "m4a",
  "audio/m4a": "m4a", "audio/x-m4a": "m4a", "audio/mpeg": "mp3", "audio/ogg": "ogg", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
const sign = (env: Env, key: string, mime: string, size: number, exp: number) =>
  hmacHex(env.UPLOAD_TICKET_SECRET!, `${key}\n${mime}\n${size}\n${exp}`);

export function newKey(appId: string, ext: string): string {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `uploads/${appId}/${day}/${id}.${ext}`;
}

/** {contentType, size} -> {url, key, expiresIn}. */
export async function issueTicket(req: Request, env: Env, appId: string, origin: string): Promise<Response> {
  if (!env.UPLOAD_TICKET_SECRET) return json({ error: "tickets are off" }, 503);
  const b = (await req.json().catch(() => ({}))) as { contentType?: unknown; size?: unknown };
  const mime = String(b.contentType ?? "").toLowerCase().split(";")[0]!.trim();
  const ext = EXT[mime];
  if (!ext) return json({ error: "unsupported type" }, 415);
  const cap = LIMITS.upload.ticket.maxBytes[mime.split("/")[0] as "image" | "audio" | "video"];
  const size = Number(b.size);
  if (!Number.isInteger(size) || size <= 0) return json({ error: "size required" }, 400);
  if (size > cap) return json({ error: `too large (max ${cap} bytes)` }, 413);
  const key = newKey(appId, ext);
  const exp = Math.floor(Date.now() / 1000) + LIMITS.upload.ticket.ttlSec;
  const q = new URLSearchParams({ type: mime, size: String(size), exp: String(exp), sig: await sign(env, key, mime, size, exp) });
  return json({ url: `${origin}/v1/uploads/put/${key}?${q}`, key, expiresIn: LIMITS.upload.ticket.ttlSec }, 201);
}

/** PUT /v1/uploads/put/<key>?type&size&exp&sig — no app key: the signature is the permission, for this file only. */
export async function putWithTicket(req: Request, env: Env, key: string, q: URLSearchParams): Promise<Response> {
  if (!env.UPLOAD_TICKET_SECRET) return json({ error: "tickets are off" }, 503);
  const mime = q.get("type") ?? "", size = Number(q.get("size")), exp = Number(q.get("exp"));
  if (!timingSafeEqual(await sign(env, key, mime, size, exp), q.get("sig") ?? "")) return json({ error: "bad ticket" }, 403);
  if (exp < Date.now() / 1000) return json({ error: "ticket expired" }, 403);
  if (Number(req.headers.get("content-length")) !== size || !req.body) return json({ error: "size does not match the ticket" }, 400);
  // a ticket is good for one file: it never replaces evidence that was already sent
  const done = await env.UPLOADS.put(key, req.body, { httpMetadata: { contentType: mime }, onlyIf: new Headers({ "if-none-match": "*" }) });
  return done ? json({ key }, 201) : json({ error: "already uploaded" }, 409);
}
