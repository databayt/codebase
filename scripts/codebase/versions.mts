// Item versioning for the codebase registry.
//
// Every registry item gets a content hash (sha256 over its files' normalized
// contents, sorted by path) and a semver `version` that auto-bumps the patch
// whenever the hash changes between builds. Source of truth, committed:
//   registry/versions.json   { [name]: { version, hash, files:{path:hash}, updatedAt } }
// Served index: public/r/versions.json (same data).
// Per-version file snapshots (the merge base for `codebase update`):
//   registry/history/<name>/<version>/<registry file path>
import { createHash } from "crypto"
import fs from "fs/promises"
import path from "path"

export type RegistryFileRef = { path: string; target?: string }
export type ItemInput = { name: string; files?: RegistryFileRef[] }
export type VersionEntry = {
  version: string
  hash: string
  files: Record<string, string>
  updatedAt: string
}
export type VersionsMap = Record<string, VersionEntry>

export const INITIAL_VERSION = "1.0.0"

// CRLF -> LF, drop a BOM: the same file hashes the same on every machine.
export function normalize(text: string) {
  return text.replace(/^﻿/, "").replace(/\r\n?/g, "\n")
}

export function hashContent(text: string) {
  return createHash("sha256").update(normalize(text)).digest("hex")
}

// Item hash: sha256 over `path \0 filehash \n` lines sorted by path, so a
// renamed or added file changes the hash as well as an edited one.
export function hashItem(files: Record<string, string>) {
  const body = Object.keys(files)
    .sort()
    .map((p) => `${p}\0${files[p]}\n`)
    .join("")
  return createHash("sha256").update(body).digest("hex")
}

export function bumpPatch(version: string) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version)
  if (!m) return INITIAL_VERSION
  return `${m[1]}.${m[2]}.${Number(m[3]) + 1}`
}

export async function computeFileHashes(root: string, item: ItemInput) {
  const out: Record<string, string> = {}
  for (const f of item.files ?? []) {
    try {
      out[f.path] = hashContent(await fs.readFile(path.join(root, f.path), "utf8"))
    } catch {
      out[f.path] = "missing"
    }
  }
  return out
}

// Pure: previous map + freshly computed per-item file hashes -> next map.
export function reconcile(
  prev: VersionsMap,
  current: Record<string, Record<string, string>>,
  now: string
) {
  const next: VersionsMap = {}
  const changed: string[] = []
  for (const name of Object.keys(current).sort()) {
    const files = current[name]
    const hash = hashItem(files)
    const old = prev[name]
    if (old && old.hash === hash) {
      next[name] = old
    } else {
      next[name] = {
        version: old ? bumpPatch(old.version) : INITIAL_VERSION,
        hash,
        files,
        updatedAt: now,
      }
      changed.push(name)
    }
  }
  return { next, changed }
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T
  } catch {
    return fallback
  }
}

async function writeIfChanged(file: string, content: string) {
  try {
    if ((await fs.readFile(file, "utf8")) === content) return
  } catch {}
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, content)
}

export function historyDir(root: string, name: string, version: string) {
  return path.join(root, "registry", "history", name, version)
}

// Build step: read root registry.json (already written with source paths),
// version every item, snapshot changed versions, emit both indexes.
export async function buildVersions(root: string, opts: { now?: string } = {}) {
  const now = opts.now ?? new Date().toISOString()
  const registry = await readJson<{ items: ItemInput[] }>(
    path.join(root, "registry.json"),
    { items: [] }
  )
  const prev = await readJson<VersionsMap>(path.join(root, "registry", "versions.json"), {})

  const current: Record<string, Record<string, string>> = {}
  for (const item of registry.items) current[item.name] = await computeFileHashes(root, item)

  const { next, changed } = reconcile(prev, current, now)

  // Snapshot every (item, version) not yet on disk — also backfills the first run.
  for (const item of registry.items) {
    const entry = next[item.name]
    const dir = historyDir(root, item.name, entry.version)
    for (const f of item.files ?? []) {
      if (entry.files[f.path] === "missing") continue
      const dest = path.join(dir, f.path)
      try {
        await fs.access(dest)
      } catch {
        const text = normalize(await fs.readFile(path.join(root, f.path), "utf8"))
        await fs.mkdir(path.dirname(dest), { recursive: true })
        await fs.writeFile(dest, text)
      }
    }
  }

  const json = JSON.stringify(next, null, 2) + "\n"
  await writeIfChanged(path.join(root, "registry", "versions.json"), json)
  await writeIfChanged(path.join(root, "public", "r", "versions.json"), json)
  console.log(`Versions: ${Object.keys(next).length} items, ${changed.length} bumped.`)
  return { versions: next, changed }
}
