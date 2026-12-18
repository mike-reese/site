INSERT INTO site_observations (external_id, occurred_at, kind, path, visit_id, channel, resume_sha256)
VALUES (
  json_extract(?1, '$.external_id'),
  json_extract(?1, '$.occurred_at'),
  json_extract(?1, '$.kind'),
  json_extract(?1, '$.path'),
  json_extract(?1, '$.visit_id'),
  json_extract(?1, '$.channel'),
  json_extract(?1, '$.resume_sha256')
)
ON CONFLICT(external_id) DO UPDATE SET occurred_at = site_observations.occurred_at
WHERE kind = excluded.kind
  AND path = excluded.path
  AND visit_id = excluded.visit_id
  AND channel = excluded.channel
  AND resume_sha256 IS excluded.resume_sha256
RETURNING external_id
