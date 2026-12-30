# databayt-report

One Cloudflare Worker that files every app's "report an issue" as a GitHub issue (databayt/codebase#8).
Replaces the six per-app copies (kun, hogwarts, mkan, space, seek, codebase): one token, one pipeline,
one deploy updates web and Android at once. Live at report.databayt.org.

```
POST /v1/reports  ->  schema -> reporter(+team) -> kind -> hard filters -> self-duplicate -> rate limit
                      -> captcha -> group/corroborate -> triage -> proof + priority -> GitHub issue -> D1 -> Kun's judge
```

## API v1 (additive-only: fields are added, never removed or retyped; unknown fields are ignored)

All `/v1/*` calls except the webhook carry `x-app-id` + `x-app-key`. If a browser sends `Origin`, it must be in that
app's `origins`; calls with no `Origin` (Android, server actions) skip that check. Wrong credentials: 401. Wrong
origin: 403. Both are loud on purpose, they are integration errors.

### POST /v1/reports
Body (JSON). Only `description` is required (>= 6 chars); every optional field that is malformed is dropped, never an error.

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
| evidence | up to 5 upload keys of any kind, from a ticket or `/v1/uploads` |
| context | what the app knows by itself, all optional: `surface` (web pwa android ios desktop), `build`, `os`, `deviceModel`, `screen`, `pixelRatio`, `touch`, `online`, `connection`, `sincePageLoadSec`, `timeZone`, `lastPages[5]`, `failedRequests[5]` `{method, path, status, requestId}`, `digest` |
| turnstileToken | anonymous reporters, per app policy |

Response `200 {ref, status: "received" | "filed", issue?: {number, url}}`. The reporter always gets a `ref`. A reject
(filter, rate limit, captcha, score < 30) is **never revealed**: it answers `received`, is stored in D1 `rejects`
with its reason. `low-confidence` also answers `received` (and is hidden from `/mine` links) so the two cannot be told apart.
`422 {error:"invalid", issues}` only for a body that violates the contract (description missing or < 6 chars).
A GitHub outage never loses a report: it is stored `pending` and the cron retry files it.

Floors (mirror client-side): anonymous 30 chars / 5 tokens; signed-in 6 / 2; **support-kind** text 6 / 2 even anonymous
(people who cannot sign in are anonymous by definition). Double-click within 60 s returns the first ref.

### POST /v1/uploads
`multipart/form-data`, field `file`. png/jpeg/webp <= 2 MB, webm/m4a <= 3 MB; type is sniffed from magic bytes
(the claimed content-type is not trusted). `201 {key}` with `key = uploads/<appId>/<yyyymmdd>/<random>.<ext>` in R2.
Keys are private and appear in issues as a key, not a URL. 

### POST /v1/uploads/ticket
`{contentType, size}` -> `201 {url, key, expiresIn}`. The client PUTs the file to `url` with no key: the same shape as an S3 presign.
Streams to R2, so a recording fits: images 10 MB, audio 20 MB, video 95 MB (Cloudflare refuses a body over 100 MB). One ticket, one file, 15 minutes.

### GET /v1/reports/mine?reporter=<id>
`{reports:[{ref, title, status, kind, updatedAt, issueUrl?}]}`, scoped to the calling app, newest first, 50 max.

### The judge (private: `Authorization: Bearer <judge key>`, never from a browser)
- `GET /v1/queue?after=<unix>&waiting=1` — reports by last change, oldest first; repeats are counted in `reporters`, not listed. `waiting` = not decided.
- `GET /v1/reports/:ref` — the words, the metadata, the decision. `GET /v1/reports/:ref/evidence/:n` — a file.
- `POST /v1/reports/:ref/decision` `{verdict: reject|support|take|hold|undo, by: "auto"|<login>, kind?, confidence?, proof?, reasonEn?, reasonAr?}`.
  `auto` only decides a report that has no decision (409): a person's stands, and of two machines the first one wins.
  The service stores the decision; Kun edits the issue.
- `GET /v1/loop`, `POST /v1/loop/{config,pause,work}`, `POST /v1/claims[/release]` — what the machines share: one config, one
  pause, who holds a report and how far each fix is (`src/loop.ts`). A claim runs out by itself, so a dead machine holds nothing.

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
Team = role DEVELOPER, email in `teamEmails`, or email domain in `teamDomains`. `teamHosts` are demo schools: open to anyone, so they never make a person team, and a report from one is not from a real school.
The bucket is kept for old readers of the labels; nothing is decided by it. Only an anonymous report is dropped for a low score.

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

## Proof, priority, grouping

- **Proof**: `signal` when the app itself saw a failure (an error-page digest, a 5xx, a console error that is not browser noise), `reproduced` when the judge says so, else `none`.
- **Priority** (`src/priority.ts`): impact (blocked 40, wrong data 30, other 20, visual 10) + 10 per extra person (max 30) + real school 15 + staff 10 + evidence 5 + proof 10. 85 = P0, 60 = P1, 35 = P2. A feature is P3. It rises when more people report.
- **Grouping**: the same server failure, or near-identical words, or (support, 14 days, one school) the same shared-cause topic: live-class, timetable, app. Two lost passwords stay two cases. The second person's words are never posted on a support issue.

## Config

`APPS` (secret, JSON): `{ "<appId>": { keyHash, repo, origins[], captcha: "required"|"optional", teamEmails[], teamDomains?, teamHosts?, tenants?, supportRepo?, supportLogin?, shortReports? } }`.
`shortReports: true` gives signed-out people the signed-in floor (6 characters, 2 words) and never drops their report for a low score; spam and gibberish are still dropped.
`keyHash` = sha256 hex of the app key (`printf %s "$KEY" | shasum -a 256`). `origins`: `https://x.com`, `https://*.x.com` (also matches the apex), `http://localhost:*`.
Other secrets: `JUDGE_KEY_HASH` (sha256 hex of the judge key), `UPLOAD_TICKET_SECRET`, `GITHUB_TOKEN` (the one token), `GITHUB_WEBHOOK_SECRET`, `REPORT_IP_SALT`, optional `TURNSTILE_SECRET` / `TURNSTILE_SECRETS` (`{appId: secret}`).
The key of a browser-only app is visible in its bundle: for those the Origin check + Turnstile + rate limit are the guard; apps with a server (hogwarts server action,
the mobile API route) should call from the server and keep the key secret.

**Issue queue** (`src/issues.ts`, databayt/kun#630): the webhook also puts an issue a teammate opens by hand on a list, and a free machine takes the next one (`/v1/issues`, behind the judge key). It is off until `POST /v1/issues/config {on, repos, delay, lead}`.

D1 (`migrations/`, apply with `npx wrangler d1 migrations apply databayt-report --remote` before a deploy that needs one): `reports`, `rejects`, `rate`, `corroborations`. Rate limits (fixed window in D1, no Durable Object): 5 per reporter / 10 min, 30 per app+tenant / hour.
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
6. Screenshot viewing: through the judge's evidence route, in Kun.
7. `scripts/bootstrap-report-labels.sh` missing in codebase; this service creates labels lazily instead.
