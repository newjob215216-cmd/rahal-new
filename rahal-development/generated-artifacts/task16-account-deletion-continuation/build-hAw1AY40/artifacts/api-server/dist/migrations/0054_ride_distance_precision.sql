-- Preserve existing ride values while allowing meter-level distance for
-- server-authoritative state API saves.
ALTER TABLE rides ALTER COLUMN distance_km TYPE numeric(10,3);