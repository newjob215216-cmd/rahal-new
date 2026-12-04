CREATE TABLE IF NOT EXISTS ride_sessions (
  client_ride_id text PRIMARY KEY,
  owner_id text NOT NULL,
  motorcycle_id text NOT NULL REFERENCES motorcycles(id),
  state text NOT NULL DEFAULT 'IDLE',
  started_at timestamptz NOT NULL,
  stopped_at timestamptz,
  discard_at timestamptz,
  distance_km numeric(10,3) NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 0,
  device_metadata jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ride_sessions_state_check CHECK (state IN ('IDLE','ACTIVE','PAUSED','STOPPING','SAVED','DISCARDED'))
);
CREATE INDEX IF NOT EXISTS ride_sessions_owner_idx ON ride_sessions(owner_id, updated_at);
CREATE INDEX IF NOT EXISTS ride_sessions_discard_idx ON ride_sessions(discard_at);
CREATE UNIQUE INDEX IF NOT EXISTS ride_sessions_active_motorcycle_idx
  ON ride_sessions(owner_id, motorcycle_id) WHERE state IN ('ACTIVE','PAUSED','STOPPING');
CREATE TABLE IF NOT EXISTS ride_attempt_audit (
  id text PRIMARY KEY,
  client_ride_id text NOT NULL,
  owner_id text NOT NULL,
  motorcycle_id text NOT NULL,
  event text NOT NULL,
  started_at timestamptz NOT NULL,
  discarded_at timestamptz,
  distance_km numeric(10,1) NOT NULL,
  duration_seconds integer NOT NULL,
  reason text,
  device_metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ride_attempt_audit_owner_idx ON ride_attempt_audit(owner_id, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS ride_attempt_audit_client_event_unique ON ride_attempt_audit(client_ride_id, event);
ALTER TABLE ride_sessions ALTER COLUMN distance_km TYPE numeric(10,3);
ALTER TABLE ride_attempt_audit ALTER COLUMN distance_km TYPE numeric(10,3);
ALTER TABLE motorcycles ALTER COLUMN current_mileage TYPE numeric(10,3);