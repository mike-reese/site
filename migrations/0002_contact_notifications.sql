-- Existing requests predate email delivery. Keep them available for manual review,
-- but do not send unexpected notifications for historical rows.
ALTER TABLE contact_requests ADD COLUMN notification_status TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE contact_requests ADD COLUMN notification_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE contact_requests ADD COLUMN notification_due_at TEXT;
ALTER TABLE contact_requests ADD COLUMN notification_lease_until TEXT;
ALTER TABLE contact_requests ADD COLUMN notification_accepted_at TEXT;
ALTER TABLE contact_requests ADD COLUMN notification_message_id TEXT;
ALTER TABLE contact_requests ADD COLUMN notification_last_error TEXT;

CREATE INDEX contact_requests_notifications
  ON contact_requests (notification_status, notification_due_at, notification_lease_until);
