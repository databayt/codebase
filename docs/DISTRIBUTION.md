# Distribution — upstream → codebase → products

codebase is the one place shared UI is maintained. Products follow it; they do not fork it.

```
shadcn/ui, radix (upstream)  →  codebase (registry)  →  products (hogwarts, mkan, kun, ...)
   see docs/UPSTREAM.md         cb.databayt.org/r        codebase.lock.json in each repo
```

Upstream changes land in codebase first (see `UPSTREAM.md`). Products pull from codebase.
Everything is committed straight to `main` — no branches, no PRs, in codebase and in every product.

## Versions and hashes

`pnpm registry:build` versions every item:

- **hash** — sha256 over the item's files (CRLF/BOM normalized), sorted by path; a path is part of the hash.
- **version** — semver, starts at `1.0.0`, auto-bumps the **patch** when the hash changes vs the previous build.
  Bigger bumps (minor/major) are edited by hand in `registry/versions.json` before the next build.

| File | Role |
|---|---|
| `registry/versions.json` | committed source of truth: `{ name: { version, hash, files: { path: hash }, updatedAt } }` |
| `public/r/versions.json` | the same data, served at `https://cb.databayt.org/r/versions.json` |
| `registry/history/<name>/<version>/<path>` | snapshot of every file at every version — the merge base |

Commit `registry/versions.json` and `registry/history/` with the change that caused the bump.

## The lockfile

A product repo tracks what it took from codebase in `codebase.lock.json` at its root:

```json
{
  "registry": "https://cb.databayt.org/r",
  "items": {
    "activity-goal": {
      "version": "1.0.2",
      "hash": "<item hash of that version>",
      "installedAt": "2026-12-02T07:00:00.000Z",
      "files": { "src/components/atom/activity-goal.tsx": "<hash of the file as installed>" }
    }
  }
}
```

`files` keys are repo-relative paths (the registry `target` placed under `src/` when the repo has one).
The file hash is the hash of the file **as shipped** at that version, so a difference on disk means a local edit.

## Commands

Run `pnpm codebase <cmd>` in codebase, or from anywhere:
`pnpm --dir ../codebase codebase <cmd> --repo <path>`.

- `status [--repo <path>...] [--json]` — default repos: `registry/consumers.json`. Per locked item:
  `current`, `behind` (a newer version exists), `locally-edited` (file hash ≠ lock), `missing` (file gone),
  `unknown` (item no longer in the registry).
- `adopt <item> --repo <path> [--from <dir>]` — start tracking an item the repo already has, without reinstalling.
  The lock records the historical version whose files match best, so local differences show as `locally-edited`.
  Also the way to **close a conflict**: after resolving markers, run `adopt` again.
- `update <item> --repo <path> [--dry-run]` — per file 3-way merge via `git merge-file`:
  base = the version in the lock (from `registry/history`), ours = the repo file, theirs = the current registry file.
  Unedited files fast-forward; non-overlapping local edits are kept; overlaps are written with
  `<<<<<<< local / ||||||| base / >>>>>>> codebase` markers and listed, and the command exits **2** without touching the lock.
  On success the lock moves to the new version (file hashes = the shipped content, so kept local edits stay visible in `status`).
  It never commits; it prints the `git -C <repo> commit ... -- <paths>` line to run.

## Rules

1. Edit shared UI in **codebase**, then `pnpm registry:build`, commit, push to `main`.
2. In a product, a local edit to a tracked file is allowed but is a debt: `status` shows it, `update` merges around it.
   Prefer sending the change upstream to codebase.
3. A product update is one commit on the product's `main`, with pathspecs, referencing an issue:
   `git -C <repo> commit -m "chore(codebase): update <item> 1.0.0 -> 1.0.1 (Refs #N)" -- <files> codebase.lock.json`.
4. First install still uses `npx shadcn add @codebase/<name>`; then `adopt` records the lock entry.
