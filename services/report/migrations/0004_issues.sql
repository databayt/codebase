-- Issues waiting for a machine (databayt/kun). GitHub's webhook fills it the moment a teammate opens one; a free machine takes
-- the next. Only the title is kept: the machine reads the rest from GitHub, as it is when it starts.
CREATE TABLE IF NOT EXISTS issues (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  repo        TEXT NOT NULL,             -- short name: kun
  number      INTEGER NOT NULL,
  title       TEXT NOT NULL,
  author      TEXT NOT NULL,
  approved    INTEGER NOT NULL DEFAULT 0,-- the lead opened it, or said yes on it
  state       TEXT NOT NULL,             -- waiting | running | asks | done | gone
  why         TEXT NOT NULL DEFAULT '',
  priority    INTEGER NOT NULL DEFAULT 2,
  ready_at    INTEGER NOT NULL,          -- nobody takes it before this; every edit moves it
  by          TEXT,
  until       INTEGER,                   -- after this another machine may take it: one that died holds nothing for good
  tries       INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  UNIQUE (repo, number)
);
CREATE INDEX IF NOT EXISTS issues_next ON issues (state, ready_at);
