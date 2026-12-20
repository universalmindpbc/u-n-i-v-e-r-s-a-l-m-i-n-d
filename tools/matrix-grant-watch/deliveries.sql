CREATE TABLE IF NOT EXISTS grant_watch.deliveries (
  day date PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(),
  checked_at timestamptz, successful jsonb, failed jsonb
);
REVOKE ALL ON grant_watch.deliveries FROM PUBLIC, um_matrix, um_investor;
GRANT INSERT(day), SELECT(day,started_at,checked_at,failed), UPDATE(started_at,checked_at,successful,failed) ON grant_watch.deliveries TO um_grants;
