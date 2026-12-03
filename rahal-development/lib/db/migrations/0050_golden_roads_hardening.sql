ALTER TABLE golden_roads ADD COLUMN IF NOT EXISTS geometry_evidence_url text;
ALTER TABLE golden_roads DROP CONSTRAINT IF EXISTS golden_roads_publish_requirements;
ALTER TABLE golden_roads ADD CONSTRAINT golden_roads_publish_requirements CHECK (
 is_published = false OR (motorcycle_access = true AND verification_status = 'PUBLISHED' AND verified_at IS NOT NULL
 AND verification_notes <> '' AND geometry_evidence_url ~ '^https?://'
 AND jsonb_array_length(source_urls) > 0 AND jsonb_array_length(motorcycle_access_proof_urls) > 0
 AND jsonb_array_length(provenance) > 0 AND route_geometry IS NOT NULL AND start_point IS NOT NULL AND end_point IS NOT NULL
 AND route_length_meters > 0 AND estimated_ride_time_seconds > 0)
);
ALTER TABLE golden_roads DROP CONSTRAINT IF EXISTS golden_roads_status_lifecycle_check;
ALTER TABLE golden_roads ADD CONSTRAINT golden_roads_status_lifecycle_check CHECK
 (is_published = false OR verification_status = 'PUBLISHED');