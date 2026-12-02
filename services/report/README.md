# databayt-report

One Cloudflare Worker that files every app's "report an issue" as a GitHub issue (databayt/codebase#8).
Replaces the six per-app copies (kun, hogwarts, mkan, space, seek, codebase): one token, one pipeline,
one deploy updates web and Android at once. Not deployed; no resources created.

```
POST /v1/reports  ->  schema -> reporter(+team) -> kind -> hard filters -> self-duplicate -> rate limit
                      -> captcha -> dedupe/corroborate -> triage -> score -> bucket -> GitHub issue -> D1
```

## API v1 (additive-only: fields are added, never removed or retyped; unknown fields are ignored)

All `/v1/*` calls except the webhook carry `x-app-id` + `x-app-key`. If a browser sends `Origin`, it must be in that
app's `origins`; calls with no `Origin` (Android, server actions) skip that check. Wrong credentials: 401. Wrong
origin: 403. Both are loud on purpose, they are integration errors.

### POST /v1/reports
Body (JSON). Only `description` is required (>= 10 chars); every optional field that is malformed is dropped, never an error.

| field | notes |
|---|---|
| description | up to 2000 chars |
| category | visual broken data slow confusing auth i18n other |
| pageUrl, route | query string and fragment are stripped server-side |
| steps, expected, actual | optional text |
| severityHint | low medium high critical |
| tenantId | explicit; hogwarts sends `schoolId` |
| reporter | `{ id?, email?, role?, name? }`. `id` present = authenticated. Email is used only for team detection, never stored or printed |
| locale, dir, viewport (`WxH`), userAgent, appVersion, lockVersion | context |
| consoleErrors | up to 10 strings x 300 chars |
| screenshotKey, voiceKey | from `/v1/uploads`; must belong to the calling app |
| turnstileToken | anonymous reporters, per app policy |

Response `200 {ref, status: "received" | "filed", issue?: {number, url}}`. The reporter always gets a `ref`. A reject
(filter, rate limit, captcha, score < 30) is **never revealed**: it answers `received`, is stored in D1 `rejects`
with its reason. `low-confidence` also answers `received` (and is hidden from `/mine` links) so the two cannot be told apart.
`422 {error:"invalid", issues}` only for a body that violates the contract (description missing or < 10 chars).
A GitHub outage never loses a report: it is stored `pending` and the cron retry files it.

Floors (mirror client-side): anonymous 30 chars / 5 tokens; signed-in 10 / 3; **support-kind** text 10 / 3 even anonymous
(people who cannot sign in are anonymous by definition). Double-click within 60 s returns the first ref.

### POST /v1/uploads
`multipart/form-data`, field `file`. png/jpeg/webp <= 2 MB, webm/m4a <= 3 MB; type is sniffed from magic bytes
(the claimed content-type is not trusted). `201 {key}` with `key = uploads/<appId>/<yyyymmdd>/<random>.<ext>` in R2.
Keys are private and appear in issues as a key, not a URL. (No presigned PUT: R2 presigning needs S3 credentials; multipart keeps it keyless.)

### GET /v1/reports/mine?reporter=<id>
`{reports:[{ref, title, status, kind, updatedAt, issueUrl?}]}`, scoped to the calling app, newest first, 50 max.

### POST /v1/github/webhook
`X-Hub-Signature-256` HMAC (secret `GITHUB_WEBHOOK_SECRET`). Subscribe to **Issues** and **Issue comments**.
Status machine on the matching `(repo, issue)`: `open -> triaged -> in-progress -> resolved | closed-not-planned`.
triaged = label `accepted`/`triaged` or a human comment; in-progress = label `in-progress` or `stage:diagnose|draft|fix|review|kb`;
closed -> resolved (`completed`) or closed-not-planned (`not_planned`); reopened -> open. Labels never move a status backwards or out of closed.
The service's own comments (`<!-- report-service`) never count as a human looking.

## Kinds, buckets, labels

`classifyKind` (Arabic + English rules on alef/ya/ta-marbuta/diacritic-folded text): **support** (cannot log in / password / PIN / OTP /
email not recognised / cannot enter the class / account) | **bug** | **feature**. A concrete defect word (500, crash, overlap, broken layout...) beats the support words.

Buckets (kun/hogwarts scoring, same weights): < 30 silent-reject (D1 only) · 30-54 low-confidence · 55-74 needs-human · >= 75 verified-report.
Team never below needs-human; 3 independent reporters on one issue -> `verified-report` + `corroborated` (bug lane); support never auto-fix (always needs-human).
Team = role DEVELOPER, email in `teamEmails`, email domain in `teamDomains`, or signed-in on a host in `teamHosts` (hogwarts demo tenants).

| | bug / feature (the existing `report` lane) | support |
|---|---|---|
| labels | `report`, `<bucket>` (verified-report / needs-human / low-confidence), `team`?, `severity/*`, `lang/ar\|en`, `type:bug\|feature`, `kind:<k>`, `app:<id>` | `support`, `dept:support`, `type:ops`, `rate:1`, `tier:1\|2`, `stage:triage`, `lane:human`, `for:<supportLogin>`?, `lang/*`, `kind:support`, `app:<id>` |
| title | `[bug/<category>] <first sentence <= 70>` | `[<topic>] <first sentence <= 70>` (topic: login, mic-camera, live-class, timetable, app, accounts, attendance-grades, fees, other) |
| marker | `<!-- report-service ref:... -->`, `<!-- score-block ... -->` | same, plus `<!-- case:<tenantSlug>/<ref> -->` |

**How it matches `kun/scripts/support/loop.mjs pull`**: it lists `--label support` issues of `databayt/hogwarts`, keeps those with label `support`,
reads the case id from `/<!-- case:(\S+) -->/` (`/` -> `-`; its first segment must be a configured school, else it defaults to alabidae),
the topic from `/^\[([a-z-]+)\]/` (so support titles use `[login]`, not `[support/login]`), and `tier:`/`stage:`/`lane:` labels. Support issues
carry no `report` label, so the `report` skill queue does not fill with desk cases. `test/loop-compat.test.ts` re-runs those reads on a filed issue.
For a non-alabidae school, map `tenantId -> slug` in the app's `tenants` config (the slug must be a `scripts/support/schools/<slug>.json`).

Titles never carry raw gibberish: if the first sentence is < 8 chars, mostly symbols or keyboard-mash, the title is `[kind/category] <category> issue on <route>`.
Bodies are scrubbed: emails, phone-like numbers, codes after pin/otp/password/رمز, URL queries and fragments are removed (hogwarts is a public repo).

Label source of truth: `kun/src/lib/report/labels.ts` is mirrored in `src/labels.ts`. `scripts/bootstrap-report-labels.sh` named in the brief does not exist in
databayt/codebase yet. Missing labels self-heal: a 422 on issue creation creates the labels, then retries once.

## Config

`APPS` (secret, JSON): `{ "<appId>": { keyHash, repo, origins[], captcha: "required"|"optional", teamEmails[], teamDomains?, teamHosts?, tenants?, supportRepo?, supportLogin? } }`.
`keyHash` = sha256 hex of the app key (`printf %s "$KEY" | shasum -a 256`). `origins`: `https://x.com`, `https://*.x.com` (also matches the apex), `http://localhost:*`.
Other secrets: `GITHUB_TOKEN` (the one token), `GITHUB_WEBHOOK_SECRET`, `REPORT_IP_SALT`, optional `TURNSTILE_SECRET` / `TURNSTILE_SECRETS` (`{appId: secret}`).
The key of a browser-only app is visible in its bundle: for those the Origin check + Turnstile + rate limit are the guard; apps with a server (hogwarts server action,
the mobile API route) should call from the server and keep the key secret.

D1 (`migrations/0001_init.sql`): `reports`, `rejects`, `rate`, `corroborations`. Rate limits (fixed window in D1, no Durable Object): 5 per reporter / 10 min, 30 per app+tenant / hour.
Triage is rules only (`src/triage.ts`); `Triager` in `src/types.ts` is the typed hook for an AI later (subscription-only rule: nothing calls a paid API).

## Develop

```
pnpm install --ignore-workspace   # standalone package, not in the codebase workspace
pnpm test                         # vitest; D1 = node:sqlite running the real migration (Node >= 22.5), GitHub mocked
pnpm exec tsc --noEmit
npx wrangler deploy --dry-run --outdir .wrangler/dry
```

## Open decisions

1. D1 vs Neon: D1 holds service data (cheap, same Worker, no pool); the per-reporter history Neon could join to is not needed yet.
2. Rate limit: D1 fixed window (burst up to 2x at a window edge) vs a Durable Object; fine for report volume.
3. Turnstile: one widget/secret per app (`TURNSTILE_SECRETS`) is wired; creating the widgets and site keys per app is owed. kun is `required` and fails closed (stored `HF3_captcha`) until its secret exists.
4. GitHub App token instead of a PAT, and a per-repo webhook (or org webhook) to `/v1/github/webhook`.
5. Notifying reporters on a status change (push/WhatsApp) is not built: `/mine` is the pull side; the webhook handler is the place to add the push.
6. Screenshot viewing: keys are private; a signed read route for the team is not built.
7. `scripts/bootstrap-report-labels.sh` missing in codebase; this service creates labels lazily instead.
