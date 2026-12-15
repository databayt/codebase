-- The judge: what a report is about, how strong its proof is, how urgent it is, and who decided what.
ALTER TABLE reports ADD COLUMN topic       TEXT;
ALTER TABLE reports ADD COLUMN signature   TEXT;     -- one server failure, one value (failure.ts); NULL without one
ALTER TABLE reports ADD COLUMN proof       TEXT;     -- none | signal | reproduced
ALTER TABLE reports ADD COLUMN impact      TEXT;     -- blocked | wrong-data | visual | other
ALTER TABLE reports ADD COLUMN points      INTEGER;
ALTER TABLE reports ADD COLUMN priority    TEXT;     -- P0 | P1 | P2 | P3
ALTER TABLE reports ADD COLUMN verdict     TEXT;     -- reject | support | take | hold; NULL = waiting for the judge
ALTER TABLE reports ADD COLUMN decided_by  TEXT;     -- "auto" or a login
ALTER TABLE reports ADD COLUMN decided_at  INTEGER;
ALTER TABLE reports ADD COLUMN decision_json TEXT;   -- {kind, confidence, reasonEn, reasonAr}
CREATE INDEX IF NOT EXISTS reports_queue     ON reports (verdict, updated_at);
CREATE INDEX IF NOT EXISTS reports_signature ON reports (app, signature, created_at DESC);
