/** POST /v1/uploads — multipart (field "file") into R2. Type + size capped; magic bytes checked. */
import { LIMITS } from "./limits";
import type { Env } from "./types";

type Detected = { mime: string; ext: string; cap: number } | null;

function sniff(b: Uint8Array, claimed: string): Detected {
  const is = (...sig: number[]) => sig.every((v, i) => b[i] === v);
  if (is(0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", ext: "png", cap: LIMITS.upload.image.maxBytes };
  if (is(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg", cap: LIMITS.upload.image.maxBytes };
  if (is(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return { mime: "image/webp", ext: "webp", cap: LIMITS.upload.image.maxBytes };
  if (is(0x1a, 0x45, 0xdf, 0xa3)) return { mime: "audio/webm", ext: "webm", cap: LIMITS.upload.audio.maxBytes };
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && claimed.startsWith("audio/"))
    return { mime: "audio/mp4", ext: "m4a", cap: LIMITS.upload.audio.maxBytes };
  return null;
}

export async function handleUpload(req: Request, env: Env, appId: string): Promise<Response> {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().startsWith("multipart/form-data")) return json({ error: "multipart/form-data with a `file` field required" }, 415);
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > LIMITS.upload.audio.maxBytes + 64 * 1024) return json({ error: "too large" }, 413);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "bad form" }, 400); }
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "file field required" }, 400);

  const bytes = new Uint8Array(await (file as File).arrayBuffer());
  const kind = sniff(bytes.subarray(0, 16), (file as File).type ?? "");
  if (!kind) return json({ error: "unsupported type (png, jpeg, webp, webm, m4a)" }, 415);
  if (bytes.byteLength > kind.cap) return json({ error: `too large (max ${kind.cap} bytes)` }, 413);

  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const key = `uploads/${appId}/${day}/${id}.${kind.ext}`;
  await env.UPLOADS.put(key, bytes, { httpMetadata: { contentType: kind.mime } });
  return json({ key, type: kind.mime, bytes: bytes.byteLength }, 201);
}

/** A report may only reference keys this app uploaded. */
export function ownsKey(appId: string, key: string | undefined): boolean {
  return !key || key.startsWith(`uploads/${appId}/`);
}

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
