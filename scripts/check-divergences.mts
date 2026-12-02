/**
 * check-divergences — fail if a deliberate divergence from upstream shadcn was lost.
 *
 *   pnpm check:divergences
 *
 * Reads docs/upstream-divergences.json: [{ file, reason, assert: { type, pattern } }].
 *   present  the file must exist and its text must match /pattern/m
 *   absent   the file must exist and its text must NOT match /pattern/m
 * A missing file fails both kinds (the divergence's anchor vanished). Run after every
 * `pnpm sync:shadcn --merge` / `shadcn add <x> -o`; sync-shadcn runs it itself.
 */
import { promises as fs } from "fs"
import path from "path"

interface Divergence {
  file: string
  reason: string
  assert: { type: "present" | "absent"; pattern: string }
}

const ROOT = process.cwd()
const entries = JSON.parse(
  await fs.readFile(path.join(ROOT, "docs", "upstream-divergences.json"), "utf8")
) as Divergence[]

let failed = 0
for (const d of entries) {
  const where = `${d.file} [${d.assert.type} /${d.assert.pattern}/]`
  let text: string
  try {
    text = await fs.readFile(path.join(ROOT, d.file), "utf8")
  } catch {
    failed++
    console.error(`FAIL  ${where}\n      file is missing — ${d.reason}`)
    continue
  }
  const hit = new RegExp(d.assert.pattern, "m").test(text)
  const ok = d.assert.type === "present" ? hit : !hit
  if (!ok) {
    failed++
    console.error(
      `FAIL  ${where}\n      ${d.assert.type === "present" ? "pattern not found" : "forbidden pattern found"} — ${d.reason}`
    )
  }
}

console.log(`divergences: ${entries.length - failed}/${entries.length} hold`)
process.exit(failed ? 1 : 0)
