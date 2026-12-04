-- Preserve the immutable client event timestamp separately from Ride data so
-- FIFO offline DELETE_SAVED/RESTORE_SAVED can be validated after reconnect.
CREATE TABLE IF NOT EXISTS ride_deletion_events (
  ride_id text PRIMARY KEY REFERENCES rides(id) ON DELETE CASCADE,
  owner_id text NOT NULL,
  recorded_at timestamptz NOT NULL
);