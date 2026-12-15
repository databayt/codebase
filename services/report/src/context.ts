/** The `context` object: what the app knows without asking the reporter. Every field is optional and a bad one is dropped. */
import { z } from "zod";
import { safePath } from "./text";

const opt = <T extends z.ZodTypeAny>(s: T) => s.optional().catch(undefined);
const word = (max: number, re = /^[\w .:+/()-]+$/) => z.string().trim().min(1).max(max).regex(re);
const path = z.string().trim().max(500).transform(safePath);

/** Takes the good items of a list and drops the rest, so one bad row does not lose the others. */
const listOf = <T extends z.ZodTypeAny>(item: T, max: number) =>
  opt(z.array(z.unknown()).transform((a) => a.flatMap((x) => { const r = item.safeParse(x); return r.success ? [r.data as z.output<T>] : []; }).slice(-max)));

const request = z.object({
  method: z.string().trim().toUpperCase().regex(/^[A-Z]{3,7}$/).catch("GET"),
  path,
  status: z.number().int().min(0).max(599),
  requestId: opt(word(64, /^[\w-]+$/)),
});

export const contextSchema = z.object({
  surface: opt(z.enum(["web", "pwa", "android", "ios", "desktop"])),
  /** The commit the page was built from. */
  build: opt(word(40, /^[\w.-]+$/)),
  os: opt(word(40)),
  deviceModel: opt(word(60)),
  screen: opt(z.string().regex(/^\d{2,5}x\d{2,5}$/)),
  pixelRatio: opt(z.number().min(0.5).max(8)),
  touch: opt(z.boolean()),
  online: opt(z.boolean()),
  connection: opt(word(20)),
  sincePageLoadSec: opt(z.number().min(0).max(1e6).transform(Math.round)),
  timeZone: opt(word(60, /^[\w/+-]+$/)),
  lastPages: listOf(path, 5),
  failedRequests: listOf(request, 5),
  digest: opt(word(64, /^[\w@-]+$/)),
});
export type ReportContext = z.infer<typeof contextSchema>;
