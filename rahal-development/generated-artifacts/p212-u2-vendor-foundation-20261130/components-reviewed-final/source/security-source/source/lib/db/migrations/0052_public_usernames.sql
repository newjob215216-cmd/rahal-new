ALTER TABLE rahal_users
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS username_canonical text,
  ADD COLUMN IF NOT EXISTS username_last_changed_at timestamptz,
  ADD COLUMN IF NOT EXISTS username_change_window_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS username_change_window_count integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS rahal_users_username_canonical_unique
  ON rahal_users (username_canonical);

ALTER TABLE rahal_users
  ADD CONSTRAINT rahal_users_username_pair_check
  CHECK ((username IS NULL) = (username_canonical IS NULL));

ALTER TABLE rahal_users
  ADD CONSTRAINT rahal_users_username_change_count_check
  CHECK (username_change_window_count >= 0);