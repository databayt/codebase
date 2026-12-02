// codebase CLI — drift report + 3-way updates for product repos.
//   pnpm codebase status [--repo <path>...] [--json]
//   pnpm codebase adopt <item> --repo <path> [--from <dir>]
//   pnpm codebase update <item> --repo <path> [--dry-run]
// Never commits: `update` prints the exact git commit command. Main-only.
import { spawnSync } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"
import { fileURLToPath } from "url"
import {
  hashContent,
  hashItem,
  historyDir,
  normalize,
  type VersionsMap,
} from "./versions.mts"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const CODEBASE_ROOT = path.resolve(__dirname, "..", "..")
export const LOCK_NAME = "codebase.lock.json"
export const REGISTRY_URL = "https://cb.databayt.org/r"

export type LockEntry = {
  version: string
  hash: string
  installedAt: string
  files: Record<string, string> // repo-relative path -> hash of the file as installed
}
export type Lock = { registry: string; items: Record<string, LockEntry> }
type RegFile = { path: string; type?: string; target?: string }
type RegItem = { name: string; files?: RegFile[] }

// ---------- loading ----------
const readJson = <T,>(file: string, fallback: T): T => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T
  } catch {
    return fallback
  }
}
export const loadVersions = (root = CODEBASE_ROOT) =>
  readJson<VersionsMap>(path.join(root, "registry", "versions.json"), {})
export const loadRegistryItems = (root = CODEBASE_ROOT) =>
  readJson<{ items: RegItem[] }>(path.join(root, "registry.json"), { items: [] }).items
export const loadLock = (repo: string): Lock | null =>
  fs.existsSync(path.join(repo, LOCK_NAME))
    ? readJson<Lock>(path.join(repo, LOCK_NAME), { registry: REGISTRY_URL, items: {} })
    : null
export const saveLock = (repo: string, lock: Lock) =>
  fs.writeFileSync(path.join(repo, LOCK_NAME), JSON.stringify(lock, null, 2) + "\n")
const emptyLock = (): Lock => ({ registry: REGISTRY_URL, items: {} })

// ---------- path mapping ----------
// Where a registry file lands in a product repo: its `target` (components/atom/x.tsx)
// under src/ when the repo has one, else at the root. Files with no target fall
// back to their path inside the base dir.
export function targetOf(f: RegFile) {
  return f.target ?? f.path.replace(/^src\/registry\/bases\/base\//, "")
}
export function resolveRepoPath(repo: string, f: RegFile, lockFiles?: Record<string, string>) {
  const t = targetOf(f)
  const candidates = [path.join("src", t), t]
  for (const c of candidates) if (lockFiles && c in lockFiles) return c
  for (const c of candidates) if (fs.existsSync(path.join(repo, c))) return c
  return fs.existsSync(path.join(repo, "src")) ? candidates[0] : candidates[1]
}
const hashFile = (file: string) =>
  fs.existsSync(file) ? hashContent(fs.readFileSync(file, "utf8")) : null

// ---------- status ----------
export type ItemStatus = {
  item: string
  state: "current" | "behind" | "locally-edited" | "missing" | "unknown"
  locked: string
  latest: string | null
  behind: boolean
  edited: string[]
  missing: string[]
}

export function itemStatus(repo: string, name: string, entry: LockEntry, versions: VersionsMap): ItemStatus {
  const latest = versions[name]?.version ?? null
  const edited: string[] = []
  const missing: string[] = []
  for (const [rel, h] of Object.entries(entry.files)) {
    const cur = hashFile(path.join(repo, rel))
    if (cur === null) missing.push(rel)
    else if (cur !== h) edited.push(rel)
  }
  const behind = latest !== null && versions[name].hash !== entry.hash
  let state: ItemStatus["state"] = "current"
  if (latest === null) state = "unknown"
  else if (missing.length) state = "missing"
  else if (edited.length) state = "locally-edited"
  else if (behind) state = "behind"
  return { item: name, state, locked: entry.version, latest, behind, edited, missing }
}

export function repoStatus(repo: string, versions: VersionsMap) {
  const lock = loadLock(repo)
  if (!lock) return { repo, lock: false, items: [] as ItemStatus[] }
  return {
    repo,
    lock: true,
    items: Object.entries(lock.items).map(([n, e]) => itemStatus(repo, n, e, versions)),
  }
}

// ---------- adopt ----------
// Records a lock entry for files a repo already has. The recorded version is the
// historical version whose files best match (newest on ties); the recorded file
// hashes are THAT version's, so any local difference reads as locally-edited.
export function adopt(repo: string, name: string, opts: { from?: string; root?: string; now?: string } = {}) {
  const root = opts.root ?? CODEBASE_ROOT
  const versions = loadVersions(root)
  const item = loadRegistryItems(root).find((i) => i.name === name)
  if (!item || !versions[name]) throw new Error(`unknown item: ${name}`)
  const lookIn = opts.from ?? repo
  const lock = loadLock(repo) ?? emptyLock()
  const registryFiles = item.files ?? []
  const rel = registryFiles.map((f) => ({ f, rel: resolveRepoPath(lookIn, f) }))

  const local: Record<string, string | null> = {}
  for (const { f, rel: r } of rel) local[f.path] = hashFile(path.join(lookIn, r))
  if (Object.values(local).every((h) => h === null)) throw new Error(`${name}: none of its files exist in ${lookIn}`)

  // candidate versions = those with a snapshot dir
  const histRoot = path.join(root, "registry", "history", name)
  const verDirs = fs.existsSync(histRoot) ? fs.readdirSync(histRoot) : []
  const cmp = (a: string, b: string) => {
    const pa = a.split(".").map(Number), pb = b.split(".").map(Number)
    for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i]
    return 0
  }
  verDirs.sort(cmp)
  let best = versions[name].version
  let bestScore = -1
  for (const v of verDirs) {
    let score = 0
    for (const { f } of rel) {
      const snap = hashFile(path.join(histRoot, v, f.path))
      if (snap !== null && snap === local[f.path]) score++
    }
    if (score >= bestScore) { bestScore = score; best = v }
  }
  const files: Record<string, string> = {}
  for (const { f, rel: r } of rel) {
    if (local[f.path] === null) continue // not present locally: not tracked
    files[r] = hashFile(path.join(histRoot, best, f.path)) ?? local[f.path]!
  }
  const hash = hashItem(
    Object.fromEntries(registryFiles.map((f) => [f.path, hashFile(path.join(histRoot, best, f.path)) ?? "missing"]))
  )
  lock.items[name] = { version: best, hash, installedAt: opts.now ?? new Date().toISOString(), files }
  saveLock(repo, lock)
  return lock.items[name]
}

// ---------- update (3-way) ----------
export type FileResult = { rel: string; action: "written" | "merged" | "conflict" | "unchanged" | "added" | "no-base" }
export type UpdateResult = {
  item: string
  from: string
  to: string
  files: FileResult[]
  conflicts: string[]
  written: string[]
  upToDate: boolean
}

function mergeFile(ours: string, base: string, theirs: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cb-merge-"))
  const o = path.join(dir, "ours"), b = path.join(dir, "base"), t = path.join(dir, "theirs")
  fs.writeFileSync(o, ours); fs.writeFileSync(b, base); fs.writeFileSync(t, theirs)
  const r = spawnSync("git", ["merge-file", "-p", "-L", "local", "-L", "base", "-L", "codebase", o, b, t], { encoding: "utf8" })
  fs.rmSync(dir, { recursive: true, force: true })
  if (r.status === null || r.status < 0 || r.status > 127) throw new Error(`git merge-file failed: ${r.stderr}`)
  return { text: r.stdout, conflict: r.status > 0 }
}

export function update(repo: string, name: string, opts: { dryRun?: boolean; root?: string; now?: string } = {}): UpdateResult {
  const root = opts.root ?? CODEBASE_ROOT
  const versions = loadVersions(root)
  const lock = loadLock(repo)
  const entry = lock?.items[name]
  if (!lock || !entry) throw new Error(`${name} is not in ${path.join(repo, LOCK_NAME)} (run adopt first)`)
  const cur = versions[name]
  const item = loadRegistryItems(root).find((i) => i.name === name)
  if (!cur || !item) throw new Error(`unknown item: ${name}`)

  const result: UpdateResult = { item: name, from: entry.version, to: cur.version, files: [], conflicts: [], written: [], upToDate: false }
  const newFiles: Record<string, string> = {}
  const baseDir = historyDir(root, name, entry.version)

  for (const f of item.files ?? []) {
    const rel = resolveRepoPath(repo, f, entry.files)
    const abs = path.join(repo, rel)
    const theirs = normalize(fs.readFileSync(path.join(root, f.path), "utf8"))
    const theirsHash = hashContent(theirs)
    newFiles[rel] = theirsHash
    const lockedHash = entry.files[rel]
    const ours = fs.existsSync(abs) ? normalize(fs.readFileSync(abs, "utf8")) : null
    const write = (text: string) => { if (!opts.dryRun) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, text) } result.written.push(rel) }

    if (lockedHash === undefined && ours === null) { write(theirs); result.files.push({ rel, action: "added" }); continue }
    if (ours === null) { write(theirs); result.files.push({ rel, action: "written" }); continue }
    const oursHash = hashContent(ours)
    if (oursHash === theirsHash) { result.files.push({ rel, action: "unchanged" }); continue }
    if (lockedHash !== undefined && oursHash === lockedHash) { write(theirs); result.files.push({ rel, action: "written" }); continue }

    const basePath = path.join(baseDir, f.path)
    const haveBase = fs.existsSync(basePath)
    const base = haveBase ? fs.readFileSync(basePath, "utf8") : ""
    const m = mergeFile(ours, base, theirs)
    write(m.text)
    if (m.conflict || !haveBase) {
      result.conflicts.push(rel)
      result.files.push({ rel, action: haveBase ? "conflict" : "no-base" })
    } else result.files.push({ rel, action: "merged" })
  }

  result.upToDate = result.written.length === 0 && entry.hash === cur.hash
  if (!opts.dryRun && result.conflicts.length === 0) {
    lock.items[name] = { version: cur.version, hash: cur.hash, installedAt: opts.now ?? new Date().toISOString(), files: newFiles }
    saveLock(repo, lock)
  }
  return result
}

// ---------- consumers + CLI ----------
export const consumers = (root = CODEBASE_ROOT): string[] =>
  readJson<{ repos: string[] }>(path.join(root, "registry", "consumers.json"), { repos: [] }).repos.map((r) =>
    path.resolve(root, r), // entries are relative to the codebase checkout, so the public file names no local path
  )

function flags(argv: string[]) {
  const pos: string[] = []
  const f: Record<string, string[] | boolean> = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith("--")) { pos.push(a); continue }
    const k = a.slice(2)
    if (k === "json" || k === "dry-run") { f[k] = true; continue }
    const vals = (f[k] as string[]) ?? []
    while (argv[i + 1] && !argv[i + 1].startsWith("--")) vals.push(argv[++i])
    f[k] = vals
  }
  return { pos, f }
}

function main(argv: string[]) {
  const [cmd, ...rest] = argv
  const { pos, f } = flags(rest)
  const repos = ((f.repo as string[]) ?? []).map((r) => path.resolve(r))
  if (cmd === "status") {
    const versions = loadVersions()
    const targets = repos.length ? repos : consumers().filter((r) => fs.existsSync(r))
    const out = targets.map((r) => repoStatus(r, versions))
    if (f.json) { console.log(JSON.stringify(out, null, 2)); return 0 }
    for (const r of out) {
      console.log(`\n${r.repo}`)
      if (!r.lock) { console.log(`  no ${LOCK_NAME} (adopt an item to start tracking)`); continue }
      if (!r.items.length) console.log("  lock is empty")
      for (const s of r.items) {
        const extra = [s.behind ? `behind ${s.locked} -> ${s.latest}` : "", s.edited.length ? `edited: ${s.edited.join(", ")}` : "", s.missing.length ? `missing: ${s.missing.join(", ")}` : ""].filter(Boolean).join("; ")
        console.log(`  ${s.state.padEnd(15)} ${s.item}@${s.locked}${extra ? "  " + extra : ""}`)
      }
    }
    return 0
  }
  if (cmd === "adopt" || cmd === "update") {
    const name = pos[0]
    if (!name || repos.length !== 1) { console.error(`usage: codebase ${cmd} <item> --repo <path>${cmd === "adopt" ? " [--from <dir>]" : " [--dry-run]"}`); return 1 }
    const repo = repos[0]
    try {
      if (cmd === "adopt") {
        const e = adopt(repo, name, { from: (f.from as string[] | undefined)?.[0] })
        console.log(`adopted ${name}@${e.version} (${Object.keys(e.files).length} files) into ${path.join(repo, LOCK_NAME)}`)
        return 0
      }
      const r = update(repo, name, { dryRun: !!f["dry-run"] })
      for (const x of r.files) console.log(`  ${x.action.padEnd(9)} ${x.rel}`)
      console.log(`${name}: ${r.from} -> ${r.to}${f["dry-run"] ? " (dry run, nothing written)" : ""}`)
      if (r.conflicts.length) {
        console.error(`CONFLICTS in: ${r.conflicts.join(", ")} — resolve the markers, then run: codebase adopt ${name} --repo ${repo}`)
        return 2
      }
      if (!f["dry-run"] && (r.written.length || !r.upToDate)) {
        const paths = [...new Set([...r.written, LOCK_NAME])]
        console.log(`\ncommit on main:\n  git -C ${repo} commit -m "chore(codebase): update ${name} ${r.from} -> ${r.to}" -- ${paths.join(" ")}`)
      }
      return 0
    } catch (e) { console.error((e as Error).message); return 1 }
  }
  console.error("usage: codebase <status|adopt|update> ...")
  return 1
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)))
}
