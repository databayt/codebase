# Upstream — how codebase mirrors shadcn/ui

codebase is a shadcn registry. It follows `shadcn-ui/ui` (`apps/v4`) the way
upstream builds its own site, and diverges only where listed below.

| | |
|---|---|
| Upstream | `shadcn-ui/ui@c1ead5c9` (2026-11-30), `shadcn@4.23.1` — pin lives in `vendor/shadcn/pin.json` |
| Local clone | `/Users/abdout/oss/shadcn-ui` (read-only reference) |
| Base / style | **Base UI** (`@base-ui/react`) / **base-vega** — vega is the base style closest to the old new-york look |
| Namespace | `@codebase` → `https://cb.databayt.org/r/{name}.json` |

## The mapping

| codebase | shadcn/ui | Where |
|---|---|---|
| UI | ui (`registry:ui`) | `src/components/ui/` — installed via the CLI, not republished |
| Atoms | components (`registry:component`) | sources `src/components/atom/`, manifest `src/registry/bases/base/components/_registry.ts`, demos `src/examples/base/<atom>-demo.tsx`, docs `content/atoms/` |
| Templates | blocks (`registry:block`) | `src/registry/bases/base/blocks/<name>/`, manifest `blocks/_registry.ts`, gallery `/templates` |

Pipeline (ports of upstream files, same names):

- `scripts/build-registry.mts` (`pnpm registry:build`): `src/registry/__index__.tsx`,
  `__components__/` lazy shards, `__blocks__.json`, `src/examples/__index__.tsx`,
  root `registry.json`, then `shadcn build` → `public/r/<name>.json`.
- `scripts/capture-registry.mts` (`pnpm registry:capture [names]`): light/dark PNGs
  in `public/r/styles/base-vega/` (dev server on 3000; 1x for the repo's media guard).
- `src/lib/registry.ts`, `src/lib/blocks.ts`, `src/lib/categories.ts`,
  `src/components/docs/block-display.tsx`, `block-viewer.tsx`, `component-preview.tsx`,
  `component-source.tsx`, `src/app/[lang]/(view)/view/[style]/[name]`.

## Deliberate divergences

The source of truth is **`docs/upstream-divergences.json`**: `[{ file, reason, assert: { type: "present" | "absent", pattern } }]`.
`pnpm check:divergences` (`scripts/check-divergences.mts`) exits 1 if any assertion fails, and
`pnpm sync:shadcn --merge` runs it after every merge. Add an entry when you diverge; never
describe a divergence only in prose. The nine families it guards:

1. **Site chrome is ours**: header-01, footer-01, `atom/page-header.tsx`, page nav, homepage,
   templates hero. Upstream's shell is not adopted; only its internals are.
2. **i18n**: view route is `/[lang]/view/[style]/[name]` so templates render RTL on `/ar`.
3. **Atoms stay in `src/components/atom/`** and install to `components/atom/<name>.tsx` via an explicit `target`.
4. **Section templates take `{ dictionary, lang }`**, ship an en/ar `<name>-dictionary.ts`, and every template file has a unique basename.
5. **One style**: `base-vega` only, `rtl: true`.
6. **Our own references**: `@codebase/<atom>` in `registryDependencies`.
7. **Kept ui extras**: `form`, `sonner`, `faceted`, `sortable`, `custom-video-player`,
   `international-demo` (the sync tool treats these as PROTECTED); `chart.tsx` pinned to recharts 2
   (PINNED); useRender wrappers carry `"use client"`.
8. **`sheet.tsx` RTL fix**: `side` is a physical edge; no `rtl:` flips, `border-r` / `border-l`,
   `left-0` / `right-0`. The CLI's RTL pass re-breaks it on every `shadcn add sheet -o`.
9. **`cn` from the `cn` package** (shadcn's 2026-09 migration): `lib/utils.ts` re-exports it.

Our design (brand, colour, spacing) lives in tokens (`src/app/globals.css`), atoms, templates,
blocks and site chrome, never in `ui/` class edits.

## Downstream note

Products (hogwarts, mkan, souq…) are still on Radix. `@codebase` items now ship
Base UI call sites (`render`, not `asChild`); installing one into a Radix app means
installing its Base UI primitives too. A `bases/radix/` lane can be added later in
the same layout if a Radix consumer needs it.

## Staying in sync

Cadence: **monthly full sync** (`--merge`), **weekly drift report** (`--merge ... --dry-run`).

### Monthly: one command

```bash
git -C /Users/abdout/oss/shadcn-ui fetch
pnpm sync:shadcn --merge origin/main --dry-run   # what would happen
pnpm sync:shadcn --merge origin/main --add-new   # do it (pin advances, divergences re-checked)
```

What `--merge <newSha>` does (`scripts/sync-shadcn.mts`):

1. **Snapshots** the old pin and the new sha into `vendor/shadcn/<sha8>/{ui,hooks,lib}` — the
   base-vega files exactly as the shadcn CLI installs them into this repo's config (upstream
   `bases/base/*` source + `style-vega.css` style map + prettier tailwind/import sort, then
   `shadcn add` with our `components.json`: lucide icons, RTL, aliases). Built from git objects of
   the local clone, so no network is needed for upstream and both sides share one pipeline.
   Verified byte-for-byte against the live `ui.shadcn.com/r/styles/base-vega` registry.
   Tooling is npm-installed once under `node_modules/.cache/sync-shadcn/tools`.
2. **Three-way merges** every mirrored file with `git merge-file ours base theirs`
   (`ours` = `src/components/ui|hooks|lib`, `base` = old snapshot, `theirs` = new snapshot):
   `ours == base` takes theirs; `theirs == base` keeps ours; otherwise a real merge.
   Conflicts are left as markers, listed, and exit code 2. Resolve them preserving the
   divergences, then run `pnpm check:divergences`.
3. PROTECTED / PINNED files are never touched (an upstream change to one is listed to review by
   hand). New upstream files are listed and written only with `--add-new`; upstream removals are
   listed, never deleted.
4. Advances `vendor/shadcn/pin.json` and runs `check:divergences`.

Afterwards: bump the table above and `devDependencies.shadcn`, `pnpm install`,
`pnpm exec tsc --noEmit`, `pnpm exec shadcn registry validate`, read the new entries in
`apps/v4/content/docs/changelog/` in the clone and note adopted/skipped below.
Keep only the pin's snapshot and the previous one in `vendor/shadcn/` (delete older directories).

### Weekly

- `pnpm sync:shadcn --merge origin/main --dry-run` after a `git fetch` of the clone: exact
  (not HTTP-noisy) list of upstream changes against our tree.
- `pnpm sync:shadcn` — the HTTP radar against ui.shadcn.com. Coarse: it reports one-line drift
  for icon placeholders and import order on most files; treat it as a hint, `--merge --dry-run` as truth.
- `npx shadcn add <component> --diff` — CLI drift for one primitive; never `-o` a PROTECTED file.
- Site internals (view route, block viewer, registry libs): diff the ported files above against the clone.
- Radix to Base history and behavior notes: `.migration/`.

## Sync log

### 2026-12-02: `c2a67849` to `c1ead5c9` (`shadcn@4.21.4` to `4.23.1`)

- Upstream's `bases/base` between the two pins changed only by **adding** `ui/code-block`,
  `ui/trace`, `hooks/use-highlighted-code`, `lib/highlighter` (+ matching `cn-*` rules in
  `style-vega.css`). All 60 other mirrored files are byte-identical upstream, so the three-way
  merge was a no-op for existing code; no conflicts.
- Adopted: Trace + Code Block (2026-10 changelog; they complete the chat set we already mirror:
  bubble, message, marker, attachment, questionnaire, message-scroller) with their hook and
  highlighter (uses `shiki`, already a dependency); `shadcn` devDependency to `^4.23.1`;
  `cn` import from the `cn` package in the five kept ui extras (the `cn` migration was otherwise
  already done).
- Skipped: AI Elements patterns (docs-site content, not `ui/`); CLI internals (zod 4, MCP SDK v2,
  `add --all` style filter) which only affect the CLI binary; `shadcn migrate cn` (would rewrite
  184 imports outside ui/lib, and `@/lib/utils` already re-exports `cn`).

