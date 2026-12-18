CREATE TABLE site_observations (
  external_id TEXT PRIMARY KEY NOT NULL,
  occurred_at TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('page_view', 'resume_click', 'contact_click')),
  path TEXT NOT NULL,
  visit_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('unattributed', 'referral', 'search', 'social')),
  resume_sha256 TEXT,
  CHECK ((kind = 'resume_click') = (resume_sha256 IS NOT NULL))
);

CREATE INDEX site_observations_by_time ON site_observations (occurred_at);
