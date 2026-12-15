-- The loop on many machines: who holds a report, what each one is doing, and the one pause and one config for all of them.
CREATE TABLE IF NOT EXISTS claims (
  key    TEXT PRIMARY KEY,            -- judge:<ref> | judge:<repo>#<n> | fix:<repo>#<n> | ship:<repo>
  by     TEXT NOT NULL,               -- the machine's login
  until  INTEGER NOT NULL             -- after this anyone may take it: a machine that died holds nothing for good
);
CREATE TABLE IF NOT EXISTS work (
  repo        TEXT NOT NULL,
  number      INTEGER NOT NULL,
  json        TEXT NOT NULL,
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (repo, number)
);
CREATE INDEX IF NOT EXISTS work_recent ON work (updated_at DESC);
CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,       -- config | paused
  json        TEXT NOT NULL,
  updated_at  INTEGER NOT NULL
);
