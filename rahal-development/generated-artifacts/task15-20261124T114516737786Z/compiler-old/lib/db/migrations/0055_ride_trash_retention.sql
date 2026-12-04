-- Ride Trash has its own seven-day soft-delete lifecycle. It deliberately does
-- not share or alter motorcycles.purge_at (Motorcycle Trash retains its 30 days).
ALTER TABLE rides
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS purge_at timestamptz;

ALTER TABLE ride_sessions
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS purge_at timestamptz;

-- Existing discarded attempts become retained trash records using their
-- original terminal timestamp. Older attempts can be soft-deleted but already
-- expired, so they remain invisible and non-restorable.
UPDATE ride_sessions
SET deleted_at = updated_at,
    purge_at = updated_at + interval '7 days'
WHERE state = 'DISCARDED'
  AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS rides_trash_motorcycle_idx
  ON rides(motorcycle_id, purge_at)
  WHERE deleted_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS ride_sessions_owner_trash_idx
  ON ride_sessions(owner_id, purge_at)
  WHERE state = 'DISCARDED' AND deleted_at IS NOT NULL;

ALTER TABLE rides
  ADD CONSTRAINT rides_deletion_retention_check
  CHECK (
    (deleted_at IS NULL AND purge_at IS NULL)
    OR (deleted_at IS NOT NULL AND purge_at IS NOT NULL AND purge_at >= deleted_at)
  );

ALTER TABLE ride_sessions
  ADD CONSTRAINT ride_sessions_deletion_retention_check
  CHECK (
    (deleted_at IS NULL AND purge_at IS NULL)
    OR (deleted_at IS NOT NULL AND purge_at IS NOT NULL AND purge_at >= deleted_at)
  );