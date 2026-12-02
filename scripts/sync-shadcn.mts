/**
 * sync-shadcn — upstream drift radar for src/components/ui/
 *
 * Fetches the shadcn/ui base-vega registry over HTTP (no clone needed), normalizes
 * upstream file content to our aliases + RTL logical properties, and diffs
 * against the local ui/ tree.
 *
 *   pnpm sync:shadcn                  # report only (default)
 *   pnpm sync:shadcn --only button,card
 *   pnpm sync:shadcn --write          # write updated/new files (protected/pinned never written)
 *   pnpm sync:shadcn --merge <sha>    # monthly full sync: snapshot + three-way merge (see below)
 *   pnpm sync:shadcn --merge <sha> --dry-run
 *
 * --merge <newSha> (the monthly sync, docs/UPSTREAM.md):
 *   1. snapshot the OLD pin and <newSha> into vendor/shadcn/<sha8>/{ui,hooks,lib}: the
 *      base-vega files exactly as the shadcn CLI installs them (style map applied, icons,
 *      RTL, aliases) from git objects of the local clone, so both sides go through the same
 *      pipeline and differ only by upstream's own changes;
 *   2. `git merge-file ours base theirs` per file: ours == base takes theirs, theirs == base
 *      keeps ours, otherwise a real merge. Conflicts are left as markers and listed (exit 2);
 *   3. upstream-new files are reported (and written only with --add-new); upstream-removed
 *      files are reported, never deleted;
 *   4. vendor/shadcn/pin.json is advanced to <newSha> (not with --dry-run) and
 *      `pnpm check:divergences` runs so a merge cannot silently drop a divergence.
 *
 * PROTECTED files are ours, not shadcn's — never compared as drift, never written.
 * PINNED files are shadcn's but intentionally held back — reported, never written.
 */
import { execFileSync, spawnSync } from "child_process"
import { promises as fs } from "fs"
import os from "os"
import path from "path"
import { pathToFileURL } from "url"

const REGISTRY_BASE = "https://ui.shadcn.com/r"
// Base UI lane, vega style (closest to the old new-york look). See docs/UPSTREAM.md.
const UPSTREAM_STYLE = "base-vega"
const UI_DIR = path.join(process.cwd(), "src", "components", "ui")

const PROTECTED = [
  "international-demo",
  "custom-video-player",
  "sortable",
  "faceted",
  "form", // react-hook-form wrapper rebuilt on useRender; not in the base registry
  "sonner", // base registry ships toast instead
  "sheet", // RTL fix: physical sides without the CLI's slide flip (docs/UPSTREAM.md)
] as const

const PINNED = ["chart"] as const // held on recharts 2; upstream targets recharts 3

// Items to skip silently (none on the Base UI lane today).
const NON_RADIX = [] as const

interface RegistryIndexItem {
  name: string
  type: string
}

interface RegistryFile {
  path: string
  content?: string
  type?: string
  target?: string
}

interface RegistryItem {
  name: string
  files?: RegistryFile[]
}

type Verdict =
  | { kind: "in-sync" }
  | { kind: "updated"; changedLines: number }
  | { kind: "new" }
  | { kind: "fetch-error"; detail: string }

/** Rewrite upstream registry aliases to this repo's aliases. */
function normalizeAliases(content: string): string {
  return content
    .replaceAll(`@/registry/${UPSTREAM_STYLE}/ui/`, "@/components/ui/")
    .replaceAll(`@/registry/${UPSTREAM_STYLE}/hooks/`, "@/hooks/")
    .replaceAll(`@/registry/${UPSTREAM_STYLE}/lib/`, "@/lib/")
    .replace(/^import \{ cn \} from "cn"$/m, 'import { cn } from "@/lib/utils"')
}

/**
 * Apply the same physical→logical class mapping `shadcn migrate rtl` applied
 * to our tree, so RTL-migrated local files don't report as eternal drift.
 * Animation utilities (slide-in-from-right etc.) are intentionally untouched,
 * matching the codemod's behavior.
 */
function normalizeRtl(content: string): string {
  const pairs: Array<[RegExp, string]> = [
    [/(?<![\w-])-left-(?=\d|\[)/g, "-start-"],
    [/(?<![\w-])-right-(?=\d|\[)/g, "-end-"],
    [/(?<![\w-])-ml-(?=\d|\[)/g, "-ms-"],
    [/(?<![\w-])-mr-(?=\d|\[)/g, "-me-"],
    [/(?<![\w-])left-(?=\d|\[|auto|px|full)/g, "start-"],
    [/(?<![\w-])right-(?=\d|\[|auto|px|full)/g, "end-"],
    [/(?<![\w-])ml-(?=\d|\[|auto|px)/g, "ms-"],
    [/(?<![\w-])mr-(?=\d|\[|auto|px)/g, "me-"],
    [/(?<![\w-])pl-(?=\d|\[|auto|px)/g, "ps-"],
    [/(?<![\w-])pr-(?=\d|\[|auto|px)/g, "pe-"],
    [/(?<![\w-])border-l-(?=\d|\[)/g, "border-s-"],
    [/(?<![\w-])border-r-(?=\d|\[)/g, "border-e-"],
    [/(?<![\w-])border-l(?![\w-])/g, "border-s"],
    [/(?<![\w-])border-r(?![\w-])/g, "border-e"],
    [/(?<![\w-])rounded-tl(?![\w])/g, "rounded-ss"],
    [/(?<![\w-])rounded-tr(?![\w])/g, "rounded-se"],
    [/(?<![\w-])rounded-bl(?![\w])/g, "rounded-es"],
    [/(?<![\w-])rounded-br(?![\w])/g, "rounded-ee"],
    [/(?<![\w-])rounded-l-(?=\d|\[)/g, "rounded-s-"],
    [/(?<![\w-])rounded-r-(?=\d|\[)/g, "rounded-e-"],
    [/(?<![\w-])rounded-l(?![\w-])/g, "rounded-s"],
    [/(?<![\w-])rounded-r(?![\w-])/g, "rounded-e"],
    [/(?<![\w-])text-left(?![\w-])/g, "text-start"],
    [/(?<![\w-])text-right(?![\w-])/g, "text-end"],
  ]
  let out = content
  for (const [re, to] of pairs) out = out.replaceAll(re, to)
  return out
}

// useRender wrappers carry a "use client" we add (they render inside server
// components here); don't count it as drift.
function normalize(content: string): string {
  return (
    normalizeRtl(normalizeAliases(content))
      .replace(/^"use client"\n\n/, "")
      .trimEnd() + "\n"
  )
}

/**
 * For comparison only: drop `rtl:` variant tokens from both sides. The RTL
 * migration adds enrichments (rtl:rotate-180, rtl:translate-x-1/2, …) that
 * upstream's physical-class files will never contain; they are intentional
 * local layer, not drift. `--write` output keeps normalize() untouched.
 */
function stripRtlVariants(content: string): string {
  return content
    .replace(/rtl:[^\s"'`]+\s?/g, "")
    .replace(/\s+"/g, '"')
    .replace(/ {2,}/g, " ")
    .replace(/ className=""/g, "")
}

// Compare modulo our "use client" and blank-line noise.
function comparable(content: string): string {
  return stripRtlVariants(
    content
      .replace(/^"use client"\n+/, "")
      .replace(/\n{2,}/g, "\n")
      .trimEnd() + "\n"
  )
}

function countChangedLines(ours: string, upstream: string): number {
  const ourLines = new Set(ours.split("\n"))
  let changed = 0
  for (const line of upstream.split("\n")) if (!ourLines.has(line)) changed++
  return changed
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`)
  return (await res.json()) as T
}

async function readLocal(file: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(UI_DIR, file), "utf8")
  } catch {
    return null
  }
}

async function inspectItem(name: string): Promise<Map<string, Verdict>> {
  const verdicts = new Map<string, Verdict>()
  let item: RegistryItem
  try {
    item = await fetchJson<RegistryItem>(
      `${REGISTRY_BASE}/styles/${UPSTREAM_STYLE}/${name}.json`
    )
  } catch (err) {
    verdicts.set(`${name}.tsx`, {
      kind: "fetch-error",
      detail: err instanceof Error ? err.message : String(err),
    })
    return verdicts
  }
  for (const file of item.files ?? []) {
    const base = path.basename(file.path)
    // The radar only watches the ui/ tree; hooks/lib payloads are installed
    // by the CLI on add and don't need drift tracking here.
    if (!file.path.includes("/ui/") || !file.content) continue
    const local = await readLocal(base)
    if (local === null) {
      verdicts.set(base, { kind: "new" })
      continue
    }
    const upstream = comparable(normalize(file.content))
    const ours = comparable(local)
    if (upstream === ours) {
      verdicts.set(base, { kind: "in-sync" })
    } else {
      verdicts.set(base, {
        kind: "updated",
        changedLines: countChangedLines(ours, upstream),
      })
    }
  }
  return verdicts
}

async function writeItem(name: string): Promise<string[]> {
  const written: string[] = []
  const item = await fetchJson<RegistryItem>(
    `${REGISTRY_BASE}/styles/${UPSTREAM_STYLE}/${name}.json`
  )
  for (const file of item.files ?? []) {
    const base = path.basename(file.path)
    if (!file.path.includes("/ui/") || !file.content) continue
    const stem = base.replace(/\.tsx?$/, "")
    if (
      (PROTECTED as readonly string[]).includes(stem) ||
      (PINNED as readonly string[]).includes(stem)
    )
      continue
    await fs.writeFile(path.join(UI_DIR, base), normalize(file.content), "utf8")
    written.push(base)
  }
  return written
}

// ---------------------------------------------------------------------------
// --merge <newSha>: snapshot + three-way merge
// ---------------------------------------------------------------------------

const ROOT = process.cwd()
const CLONE = process.env.SHADCN_CLONE ?? "/Users/abdout/oss/shadcn-ui"
const VENDOR = path.join(ROOT, "vendor", "shadcn")
const BASE_DIR = "apps/v4/registry/bases/base"
const STYLE_FILES = ["create-style-map", "transform-style-map", "transform"]

/** snapshot subfolder -> where codebase mirrors it. lib/utils.ts is ours (re-exports `cn`). */
const MIRROR: Record<string, string> = {
  ui: "src/components/ui",
  hooks: "src/hooks",
  lib: "src/lib",
}
const MIRROR_TYPE: Record<string, string> = {
  ui: "registry:ui",
  hooks: "registry:hook",
  lib: "registry:lib",
}
const IGNORE = new Set(["lib/utils.ts", "ui/_registry.ts", "hooks/_registry.ts", "lib/_registry.ts"])

function git(...args: string[]): string {
  return execFileSync("git", ["-C", CLONE, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
}

async function exists(p: string) {
  return fs.access(p).then(() => true, () => false)
}

interface Pin {
  sha: string
  shadcn: string
  date: string
}

async function readPin(): Promise<Pin> {
  return JSON.parse(await fs.readFile(path.join(VENDOR, "pin.json"), "utf8")) as Pin
}

/** Source files of base-vega at a sha: "ui/button.tsx" -> raw source with cn-* classes. */
function listBaseFiles(sha: string): string[] {
  const out: string[] = []
  for (const dir of Object.keys(MIRROR)) {
    const names = git("ls-tree", "--name-only", sha, `${BASE_DIR}/${dir}/`)
      .split("\n")
      .filter(Boolean)
    for (const full of names) {
      const rel = `${dir}/${path.basename(full)}`
      if (/\.(tsx?|mts)$/.test(rel) && !IGNORE.has(rel)) out.push(rel)
    }
  }
  return out
}

/**
 * The build-time half of upstream's pipeline, rebuilt from git objects at `sha`:
 * style map (cn-* -> vega classes) + prettier with the tailwind class sorter and the
 * import sorter, exactly as apps/v4/scripts/build-registry.mts does. Verified byte-for-byte
 * against the live ui.shadcn.com/r/styles/base-vega registry. Tooling (prettier + plugins,
 * tailwind, shadcn's deps) is npm-installed once into node_modules/.cache/sync-shadcn/tools.
 */
async function loadStyleTools(sha8: string, sha: string) {
  const tools = path.join(ROOT, "node_modules", ".cache", "sync-shadcn", "tools")
  if (!(await exists(path.join(tools, "node_modules", "prettier-plugin-tailwindcss")))) {
    console.log("  installing snapshot tooling (once)...")
    await fs.mkdir(tools, { recursive: true })
    await fs.writeFile(
      path.join(tools, "package.json"),
      JSON.stringify({
        name: "sync-shadcn-tools",
        private: true,
        dependencies: {
          prettier: "3.8.3",
          "prettier-plugin-tailwindcss": "0.7.4",
          "@ianvs/prettier-plugin-sort-imports": "4.7.1",
          tailwindcss: "4.3.5",
          "tw-animate-css": "1.4.0",
          shadcn: "4.21.4", // only for its dependency tree: ts-morph, postcss, zod, cn
        },
      })
    )
    const r = spawnSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: tools, stdio: "inherit" })
    if (r.status !== 0) throw new Error("npm install of snapshot tooling failed")
  }
  const dir = path.join(tools, "ss", sha8)
  await fs.mkdir(dir, { recursive: true })
  for (const f of STYLE_FILES) {
    const src = git("show", `${sha}:packages/shadcn/src/styles/${f}.ts`).replaceAll(
      "@/src/styles/transform",
      "./transform"
    )
    await fs.writeFile(path.join(dir, `${f}.ts`), src)
  }
  // the stylesheet prettier-plugin-tailwindcss sorts against (theme tokens, custom variants)
  const css = git("show", `${sha}:apps/v4/app/globals.css`)
    .split("\n")
    .filter((l) => !l.startsWith("@source") && !l.includes("legacy-themes"))
    .join("\n")
  const stylesheet = path.join(dir, "globals.css")
  await fs.writeFile(stylesheet, css)
  const upstreamPrettier = git("show", `${sha}:prettier.config.cjs`)
  const importOrder = JSON.parse(
    (upstreamPrettier.match(/importOrder:\s*(\[[\s\S]*?\n  \])/) ?? [])[1]
      ?.replace(/,(\s*\])/g, "$1") ?? "[]"
  ) as string[]

  const load = async (f: string) => {
    const m = await import(pathToFileURL(path.join(dir, `${f}.ts`)).href)
    return m.default && !m.createStyleMap && !m.transformStyle ? m.default : m
  }
  const { createStyleMap } = await load("create-style-map")
  const { transformStyle } = await load("transform")
  const prettier = (await import(pathToFileURL(path.join(tools, "node_modules", "prettier", "index.mjs")).href)).default
  const formatSource = (content: string, filepath: string) =>
    prettier.format(content, {
      endOfLine: "lf",
      semi: false,
      singleQuote: false,
      tabWidth: 2,
      trailingComma: "es5",
      printWidth: 80,
      importOrder,
      importOrderParserPlugins: ["typescript", "jsx", "decorators-legacy"],
      plugins: [
        path.join(tools, "node_modules", "@ianvs/prettier-plugin-sort-imports", "lib", "src", "index.js"),
        path.join(tools, "node_modules", "prettier-plugin-tailwindcss", "dist", "index.mjs"),
      ],
      tailwindStylesheet: stylesheet,
      tailwindFunctions: ["cn", "cva"],
      filepath,
    }) as Promise<string>
  return { createStyleMap, transformStyle, formatSource } as {
    createStyleMap: (css: string) => Record<string, string>
    transformStyle: (src: string, o: { styleMap: Record<string, string> }) => Promise<string>
    formatSource: (content: string, filepath: string) => Promise<string>
  }
}

function cliVersion(): string {
  const pkg = JSON.parse(execFileSync("cat", [path.join(ROOT, "package.json")], { encoding: "utf8" }))
  return String(pkg.devDependencies?.shadcn ?? pkg.dependencies?.shadcn ?? "latest").replace(/^[\^~]/, "")
}

/** Build the base-vega registry payload at `sha`, then let the shadcn CLI install it into a scratch project. */
async function snapshot(sha: string): Promise<string> {
  const full = git("rev-parse", `${sha}^{commit}`).trim()
  const sha8 = full.slice(0, 8)
  const out = path.join(VENDOR, sha8)
  if (await exists(path.join(out, "meta.json"))) {
    console.log(`  snapshot ${sha8}: cached`)
    return sha8
  }
  console.log(`  snapshot ${sha8}: building (style map + shadcn CLI install)...`)
  const { createStyleMap, transformStyle, formatSource } = await loadStyleTools(sha8, full)
  const styleMap = createStyleMap(git("show", `${full}:apps/v4/registry/styles/style-vega.css`))

  const files: Array<{ path: string; type: string; content: string }> = []
  for (const rel of listBaseFiles(full)) {
    const dir = rel.split("/")[0]
    const raw = git("show", `${full}:${BASE_DIR}/${rel}`)
    const styled = await formatSource(
      (await transformStyle(raw, { styleMap })).replaceAll("@/registry/bases/base/", "@/registry/base-vega/"),
      path.join("/registry/base-vega", rel)
    )
    files.push({ path: `registry/base-vega/${rel}`, type: MIRROR_TYPE[dir], content: styled })
  }

  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), "sync-shadcn-"))
  const components = JSON.parse(await fs.readFile(path.join(ROOT, "components.json"), "utf8"))
  delete components.registries
  await fs.mkdir(path.join(scratch, "src", "app"), { recursive: true })
  await fs.mkdir(path.join(scratch, "src", "lib"), { recursive: true })
  await fs.writeFile(path.join(scratch, "components.json"), JSON.stringify(components, null, 2))
  await fs.writeFile(
    path.join(scratch, "package.json"),
    JSON.stringify({ name: "scratch", private: true, dependencies: { next: "16.0.0", react: "19.0.0", "react-dom": "19.0.0" } })
  )
  await fs.writeFile(
    path.join(scratch, "tsconfig.json"),
    JSON.stringify({ compilerOptions: { jsx: "preserve", paths: { "@/*": ["./src/*"] } } })
  )
  await fs.writeFile(path.join(scratch, "next.config.mjs"), "export default {}\n")
  await fs.writeFile(path.join(scratch, "src/app/globals.css"), '@import "tailwindcss";\n')
  await fs.writeFile(path.join(scratch, "src/lib/utils.ts"), 'export { cn } from "cn"\n')
  await fs.writeFile(
    path.join(scratch, "all.json"),
    JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry-item.json", name: "all", type: "registry:ui", files })
  )
  const res = spawnSync(
    "npx",
    ["-y", `shadcn@${cliVersion()}`, "add", path.join(scratch, "all.json"), "-y", "-o", "--cwd", scratch],
    { encoding: "utf8", env: { ...process.env, CI: "1" } }
  )
  if (res.status !== 0) throw new Error(`shadcn add failed in ${scratch}:\n${res.stdout}\n${res.stderr}`)

  await fs.rm(out, { recursive: true, force: true })
  for (const [dir, target] of Object.entries(MIRROR)) {
    const from = path.join(scratch, target)
    if (!(await exists(from))) continue
    await fs.mkdir(path.join(out, dir), { recursive: true })
    for (const name of await fs.readdir(from)) {
      if (IGNORE.has(`${dir}/${name}`) || !files.some((f) => f.path.endsWith(`/${dir}/${name}`))) continue
      await fs.copyFile(path.join(from, name), path.join(out, dir, name))
    }
  }
  await fs.writeFile(
    path.join(out, "meta.json"),
    JSON.stringify({ sha: full, shadcnCli: cliVersion(), style: UPSTREAM_STYLE, files: files.length }, null, 2) + "\n"
  )
  await fs.rm(scratch, { recursive: true, force: true })
  return sha8
}

async function listSnapshot(sha8: string): Promise<string[]> {
  const rels: string[] = []
  for (const dir of Object.keys(MIRROR)) {
    const d = path.join(VENDOR, sha8, dir)
    if (!(await exists(d))) continue
    for (const f of await fs.readdir(d)) rels.push(`${dir}/${f}`)
  }
  return rels.sort()
}

function mirrorPath(rel: string): string {
  const [dir, ...rest] = rel.split("/")
  return path.join(ROOT, MIRROR[dir], rest.join("/"))
}

function isHeld(rel: string): string | null {
  const stem = path.basename(rel).replace(/\.tsx?$/, "")
  if (rel.startsWith("ui/") && (PROTECTED as readonly string[]).includes(stem)) return "protected"
  if (rel.startsWith("ui/") && (PINNED as readonly string[]).includes(stem)) return "pinned"
  return null
}

async function runMerge(newRef: string, opts: { dryRun: boolean; addNew: boolean }): Promise<number> {
  const pin = await readPin()
  console.log(`shadcn full sync: ${pin.sha.slice(0, 8)} (shadcn@${pin.shadcn}) -> ${newRef}\n`)
  git("rev-parse", "--verify", `${newRef}^{commit}`)
  const oldSha8 = await snapshot(pin.sha)
  const newSha8 = await snapshot(newRef)

  const oldRels = new Set(await listSnapshot(oldSha8))
  const newRels = new Set(await listSnapshot(newSha8))
  const taken: string[] = []
  const kept: string[] = []
  const merged: string[] = []
  const conflicts: Array<{ rel: string; n: number }> = []
  const held: string[] = []
  const fresh: string[] = []
  const removed: string[] = []
  const missing: string[] = []

  const readOr = async (p: string) => (await fs.readFile(p, "utf8").catch(() => null))

  for (const rel of [...newRels].sort()) {
    const theirs = await fs.readFile(path.join(VENDOR, newSha8, rel), "utf8")
    const base = oldRels.has(rel) ? await fs.readFile(path.join(VENDOR, oldSha8, rel), "utf8") : null
    const ours = await readOr(mirrorPath(rel))
    const hold = isHeld(rel)
    if (base === null) {
      if (ours === null) {
        fresh.push(rel)
        if (opts.addNew && !opts.dryRun) {
          await fs.mkdir(path.dirname(mirrorPath(rel)), { recursive: true })
          await fs.writeFile(mirrorPath(rel), theirs)
        }
      } else if (ours !== theirs) conflicts.push({ rel: `${rel} (added upstream, differs locally)`, n: 1 })
      continue
    }
    if (hold) {
      if (base !== theirs) held.push(`${rel} (${hold}; upstream changed, review by hand)`)
      continue
    }
    if (ours === null) {
      missing.push(rel)
      continue
    }
    if (base === theirs) {
      kept.push(rel)
      continue
    }
    if (ours === base) {
      taken.push(rel)
      if (!opts.dryRun) await fs.writeFile(mirrorPath(rel), theirs)
      continue
    }
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "merge-"))
    const a = path.join(tmp, "ours"), b = path.join(tmp, "base"), c = path.join(tmp, "theirs")
    await fs.writeFile(a, ours)
    await fs.writeFile(b, base)
    await fs.writeFile(c, theirs)
    const r = spawnSync("git", ["merge-file", "-p", "-L", "ours", "-L", `base@${oldSha8}`, "-L", `upstream@${newSha8}`, a, b, c], { encoding: "utf8" })
    await fs.rm(tmp, { recursive: true, force: true })
    if (r.status === null || r.status < 0 || r.status > 127) throw new Error(`git merge-file failed for ${rel}`)
    if (r.status === 0) merged.push(rel)
    else conflicts.push({ rel, n: r.status })
    if (!opts.dryRun) await fs.writeFile(mirrorPath(rel), r.stdout)
  }
  for (const rel of oldRels) if (!newRels.has(rel)) removed.push(rel)

  const list = (title: string, xs: string[]) =>
    xs.length && console.log(`  ${title} (${xs.length})\n${xs.map((x) => `      ${x}`).join("\n")}`)
  console.log(`  unchanged upstream (ours kept) : ${kept.length}`)
  list("took upstream (ours == base)", taken)
  list("clean three-way merge", merged)
  list("CONFLICT (markers written; resolve, then rerun check:divergences)", conflicts.map((c) => `${c.rel} [${c.n} hunk(s)]`))
  list("held back (protected/pinned)", held)
  list(`new upstream${opts.addNew ? " (written)" : " (not added; rerun with --add-new)"}`, fresh)
  list("removed upstream (nothing deleted)", removed)
  list("missing locally (never mirrored; skipped)", missing)

  if (!opts.dryRun) {
    const next = { sha: git("rev-parse", `${newRef}^{commit}`).trim(), shadcn: cliVersion(), date: git("show", "-s", "--format=%cs", `${newRef}^{commit}`).trim() }
    await fs.writeFile(path.join(VENDOR, "pin.json"), JSON.stringify(next, null, 2) + "\n")
    console.log(`\npin -> ${next.sha.slice(0, 8)} (shadcn@${next.shadcn}). Update docs/UPSTREAM.md, then:`)
    console.log("  pnpm check:divergences && pnpm exec tsc --noEmit")
    const chk = spawnSync("pnpm", ["check:divergences"], { stdio: "inherit" })
    if (chk.status !== 0) return 1
  }
  return conflicts.length ? 2 : 0
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const mi = args.indexOf("--merge")
  if (mi !== -1) {
    const ref = args[mi + 1]
    if (!ref || ref.startsWith("--")) throw new Error("usage: sync-shadcn --merge <newSha> [--dry-run] [--add-new]")
    process.exit(await runMerge(ref, { dryRun: args.includes("--dry-run"), addNew: args.includes("--add-new") }))
  }
  const write = args.includes("--write")
  const onlyArg = args.find((a) => a.startsWith("--only"))
  const only = onlyArg
    ? (onlyArg.includes("=")
        ? onlyArg.split("=")[1]
        : args[args.indexOf(onlyArg) + 1] ?? ""
      )
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : null

  console.log(`shadcn drift radar — upstream style: ${UPSTREAM_STYLE}\n`)

  const index = await fetchJson<RegistryIndexItem[]>(`${REGISTRY_BASE}/index.json`)
  let names = index
    .filter((i) => i.type === "registry:ui")
    .map((i) => i.name)
    .filter((n) => !(NON_RADIX as readonly string[]).includes(n))
  if (only) names = names.filter((n) => only.includes(n))

  const inSync: string[] = []
  const updated: Array<{ file: string; changedLines: number }> = []
  const fresh: string[] = []
  const errors: Array<{ file: string; detail: string }> = []

  for (const name of names) {
    if (
      (PROTECTED as readonly string[]).includes(name) ||
      (PINNED as readonly string[]).includes(name)
    )
      continue
    const verdicts = await inspectItem(name)
    for (const [file, v] of verdicts) {
      if (v.kind === "in-sync") inSync.push(file)
      else if (v.kind === "updated") updated.push({ file, changedLines: v.changedLines })
      else if (v.kind === "new") fresh.push(file)
      else errors.push({ file, detail: v.detail })
    }
  }

  // Local ui/ files with no upstream counterpart.
  const upstreamNames = new Set(names.map((n) => `${n}.tsx`))
  const localFiles = (await fs.readdir(UI_DIR)).filter((f) => f.endsWith(".tsx"))
  const localOnly = localFiles.filter((f) => {
    const stem = f.replace(/\.tsx$/, "")
    return (
      !upstreamNames.has(f) &&
      !(PROTECTED as readonly string[]).includes(stem) &&
      !(PINNED as readonly string[]).includes(stem)
    )
  })

  console.log(`  in sync     : ${inSync.length}`)
  console.log(`  protected   : ${PROTECTED.length} (${PROTECTED.join(", ")})`)
  console.log(`  pinned      : ${PINNED.length} (${PINNED.join(", ")})`)
  if (updated.length) {
    console.log(`  updated     : ${updated.length}`)
    for (const u of updated.sort((a, b) => b.changedLines - a.changedLines))
      console.log(`      ~ ${u.file} (${u.changedLines} lines differ)`)
  }
  if (fresh.length) {
    console.log(`  new upstream: ${fresh.length}`)
    for (const f of fresh) console.log(`      + ${f}`)
  }
  if (localOnly.length)
    console.log(`  local extra : ${localOnly.length} (${localOnly.join(", ")})`)
  if (errors.length) {
    console.log(`  fetch errors: ${errors.length}`)
    for (const e of errors) console.log(`      ! ${e.file}: ${e.detail}`)
  }

  if (write) {
    const targets = updated.map((u) => u.file.replace(/\.tsx$/, ""))
    const freshTargets = fresh.map((f) => f.replace(/\.tsx$/, ""))
    const all = [...new Set([...targets, ...freshTargets])]
    console.log(`\n--write: pulling ${all.length} file(s)...`)
    for (const name of all) {
      const written = await writeItem(name)
      for (const w of written) console.log(`      wrote ${w}`)
    }
    console.log("Review with: git diff src/components/ui/")
  } else if (updated.length || fresh.length) {
    console.log(`\nRun with --write to pull, or: pnpm exec shadcn add -y -o <names>`)
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
