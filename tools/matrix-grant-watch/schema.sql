-- Staging Matrix. Keep the search history outside the contact and investor schemas.
CREATE TABLE IF NOT EXISTS grant_watch.scans (
  scan_day date PRIMARY KEY,
  checked_at timestamptz NOT NULL DEFAULT now(),
  inventory jsonb NOT NULL CHECK (jsonb_typeof(inventory) = 'object'),
  failures jsonb NOT NULL CHECK (jsonb_typeof(failures) = 'array')
);
GRANT SELECT, INSERT, UPDATE ON grant_watch.scans TO um_grants;
