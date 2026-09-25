-- Contact requests sent through the MCP server's contact_me tool.
CREATE TABLE contact_requests (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  company TEXT NOT NULL,
  opportunity TEXT NOT NULL,
  reason TEXT NOT NULL,
  confidence INTEGER NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  confidence_rationale TEXT,
  contact_email TEXT NOT NULL,
  contact_name TEXT,
  user_agent TEXT,
  -- SHA-256 of a secret salt and the sender's IP address, for the daily limit only.
  ip_hash TEXT NOT NULL
);

CREATE INDEX contact_requests_by_sender ON contact_requests (ip_hash, created_at);
