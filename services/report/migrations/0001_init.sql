-- databayt-report: service data. Times are unix seconds (INTEGER) so windows are cheap arithmetic.

CREATE TABLE IF NOT EXISTS reports (
  ref           TEXT PRIMARY KEY,
  app           TEXT NOT NULL,
  repo          TEXT NOT NULL,
  tenant        TEXT,
  reporter_id   TEXT,                 -- app-scoped id; never an email
  reporter_key  TEXT NOT NULL,        -- "user:<id>" or "ip:<hash>" (rate limit + self-duplicate identity)
  kind          TEXT NOT NULL,        -- support | bug | feature
  bucket        TEXT NOT NULL,        -- low-confidence | needs-human | verified-report
  score         INTEGER NOT NULL,
  title         TEXT NOT NULL,
  status        TEXT NOT NULL,        -- pending | open | triaged | in-progress | resolved | closed-not-planned
  issue_number  INTEGER,
  issue_url     TEXT,
  dedup_of      TEXT,                 -- ref of the report this one corroborates
  category      TEXT,
  route         TEXT,
  text_key      TEXT NOT NULL,        -- scrubbed description (<= 600 chars) for similarity
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  payload_json  TEXT NOT NULL         -- scrubbed input, no email/name
);
CREATE INDEX IF NOT EXISTS reports_issue    ON reports (repo, issue_number);
CREATE INDEX IF NOT EXISTS reports_reporter ON reports (app, reporter_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS reports_recent   ON reports (app, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_self     ON reports (reporter_key, created_at DESC);

CREATE TABLE IF NOT EXISTS rejects (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  ref           TEXT NOT NULL,        -- the ref the reporter was handed
  app           TEXT NOT NULL,
  tenant        TEXT,
  reporter_key  TEXT,
  reason        TEXT NOT NULL,        -- HF1_too_short | HF7_gibberish | ... | score<30
  detail        TEXT,
  score         INTEGER,
  created_at    INTEGER NOT NULL,
  payload_json  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rejects_app ON rejects (app, created_at DESC);

CREATE TABLE IF NOT EXISTS rate (
  key     TEXT NOT NULL,
  window  INTEGER NOT NULL,           -- floor(now / windowSec)
  count   INTEGER NOT NULL,
  PRIMARY KEY (key, window)
);

-- distinct reporters who hit an already-filed issue (3 = original + 2 -> verified)
CREATE TABLE IF NOT EXISTS corroborations (
  repo          TEXT NOT NULL,
  issue_number  INTEGER NOT NULL,
  reporter_key  TEXT NOT NULL,
  ref           TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  PRIMARY KEY (repo, issue_number, reporter_key)
);
