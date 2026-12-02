import fs from "fs"
import os from "os"
import path from "path"
import { describe, expect, it, beforeEach, afterEach } from "vitest"
import { adopt, itemStatus, loadLock, repoStatus, update } from "../cli.mts"
import { bumpPatch, buildVersions, hashContent, hashItem, reconcile } from "../versions.mts"

let tmp: string
let reg: string // fake codebase root
let repo: string // fake product repo
const w = (file: string, text: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text)
}
const SRC = "src/components/atom/x.tsx"
const lines = (...l: string[]) => l.join("\n") + "\n"
const BASE = lines("a", "b", "c", "d", "e", "f", "g")

async function build(content: string) {
  w(path.join(reg, SRC), content)
  w(
    path.join(reg, "registry.json"),
    JSON.stringify({ items: [{ name: "x", files: [{ path: SRC, target: "components/atom/x.tsx" }] }] })
  )
  return buildVersions(reg, { now: "2026-01-01T00:00:00.000Z" })
}

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cb-test-"))
  reg = path.join(tmp, "codebase")
  repo = path.join(tmp, "product")
  fs.mkdirSync(reg); fs.mkdirSync(path.join(repo, "src"), { recursive: true })
})
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }))

describe("hashing", () => {
  it("is stable across CRLF/BOM and independent of file order", () => {
    expect(hashContent("a\r\nb\n")).toBe(hashContent("a\nb\n"))
    expect(hashContent("﻿a")).toBe(hashContent("a"))
    expect(hashItem({ b: "2", a: "1" })).toBe(hashItem({ a: "1", b: "2" }))
    expect(hashItem({ a: "1" })).not.toBe(hashItem({ a: "1", b: "2" }))
  })
})

describe("versions", () => {
  it("bumps patch only when the hash changes", () => {
    expect(bumpPatch("1.0.9")).toBe("1.0.10")
    const first = reconcile({}, { x: { f: "h1" } }, "t1")
    expect(first.next.x.version).toBe("1.0.0")
    const same = reconcile(first.next, { x: { f: "h1" } }, "t2")
    expect(same.next.x).toBe(first.next.x)
    expect(same.changed).toEqual([])
    const edited = reconcile(first.next, { x: { f: "h2" } }, "t3")
    expect(edited.next.x.version).toBe("1.0.1")
    expect(edited.changed).toEqual(["x"])
  })

  it("persists versions + history + served index across builds", async () => {
    await build(BASE)
    const v2 = await build(BASE.replace("a", "A"))
    expect(v2.versions.x.version).toBe("1.0.1")
    expect(fs.readFileSync(path.join(reg, "registry/history/x/1.0.0", SRC), "utf8")).toBe(BASE)
    expect(fs.existsSync(path.join(reg, "registry/history/x/1.0.1", SRC))).toBe(true)
    expect(fs.readFileSync(path.join(reg, "public/r/versions.json"), "utf8")).toBe(
      fs.readFileSync(path.join(reg, "registry/versions.json"), "utf8")
    )
    const v3 = await build(BASE.replace("a", "A"))
    expect(v3.versions.x.version).toBe("1.0.1")
  })
})

describe("status", () => {
  it("classifies current / behind / locally-edited / missing", async () => {
    await build(BASE)
    w(path.join(repo, "src/components/atom/x.tsx"), BASE)
    adopt(repo, "x", { root: reg })
    const lock = loadLock(repo)!
    const st = () => repoStatus(repo, JSON.parse(fs.readFileSync(path.join(reg, "registry/versions.json"), "utf8"))).items[0]
    expect(st().state).toBe("current")

    w(path.join(repo, "src/components/atom/x.tsx"), BASE + "local\n")
    expect(st().state).toBe("locally-edited")
    w(path.join(repo, "src/components/atom/x.tsx"), BASE)

    await build(BASE.replace("g", "G"))
    expect(st().state).toBe("behind")

    fs.rmSync(path.join(repo, "src/components/atom/x.tsx"))
    expect(st().state).toBe("missing")
    expect(lock.items.x.version).toBe("1.0.0")
    expect(itemStatus(repo, "nope", lock.items.x, {}).state).toBe("unknown")
  })

  it("adopt picks the matching historical version", async () => {
    await build(BASE)
    await build(BASE.replace("g", "G"))
    w(path.join(repo, "src/components/atom/x.tsx"), BASE) // still on 1.0.0
    const e = adopt(repo, "x", { root: reg })
    expect(e.version).toBe("1.0.0")
  })
})

describe("update (3-way)", () => {
  async function setup(local: string) {
    await build(BASE)
    w(path.join(repo, "src/components/atom/x.tsx"), BASE)
    adopt(repo, "x", { root: reg })
    w(path.join(repo, "src/components/atom/x.tsx"), local)
  }

  it("fast-forwards an unedited file and updates the lock", async () => {
    await setup(BASE)
    await build(BASE.replace("g", "G"))
    const r = update(repo, "x", { root: reg })
    expect(r.conflicts).toEqual([])
    expect(fs.readFileSync(path.join(repo, "src/components/atom/x.tsx"), "utf8")).toBe(BASE.replace("g", "G"))
    expect(loadLock(repo)!.items.x.version).toBe("1.0.1")
  })

  it("merges cleanly and preserves a non-overlapping local edit", async () => {
    await setup(BASE.replace("a", "LOCAL"))
    await build(BASE.replace("g", "G"))
    const r = update(repo, "x", { root: reg })
    expect(r.conflicts).toEqual([])
    const out = fs.readFileSync(path.join(repo, "src/components/atom/x.tsx"), "utf8")
    expect(out).toContain("LOCAL")
    expect(out).toContain("G")
    const st = repoStatus(repo, JSON.parse(fs.readFileSync(path.join(reg, "registry/versions.json"), "utf8"))).items[0]
    expect(st.state).toBe("locally-edited") // local edit still visible after update
  })

  it("writes conflict markers, lists them, and leaves the lock alone", async () => {
    await setup(BASE.replace("d", "mine"))
    await build(BASE.replace("d", "theirs"))
    const r = update(repo, "x", { root: reg })
    expect(r.conflicts).toEqual(["src/components/atom/x.tsx"])
    const out = fs.readFileSync(path.join(repo, "src/components/atom/x.tsx"), "utf8")
    expect(out).toContain("<<<<<<<")
    expect(out).toContain("mine")
    expect(out).toContain("theirs")
    expect(loadLock(repo)!.items.x.version).toBe("1.0.0")
  })

  it("dry run writes nothing", async () => {
    await setup(BASE)
    await build(BASE.replace("g", "G"))
    const r = update(repo, "x", { root: reg, dryRun: true })
    expect(r.written.length).toBe(1)
    expect(fs.readFileSync(path.join(repo, "src/components/atom/x.tsx"), "utf8")).toBe(BASE)
    expect(loadLock(repo)!.items.x.version).toBe("1.0.0")
  })
})
