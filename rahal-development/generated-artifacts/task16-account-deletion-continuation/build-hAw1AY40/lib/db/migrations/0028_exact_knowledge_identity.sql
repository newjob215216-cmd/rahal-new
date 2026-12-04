-- Task 50: make knowledge applicability an exact, reusable identity.
-- Every UNKNOWN below is an explicit dimension value and must match exactly.
ALTER TABLE "motorcycle_configurations"
  ADD COLUMN IF NOT EXISTS "engine_size" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "language" text NOT NULL DEFAULT 'UNKNOWN';

UPDATE "motorcycle_configurations"
SET "engine_size" = coalesce(nullif(trim("engine_size"), ''), 'UNKNOWN'),
    "variant" = coalesce(nullif(trim("variant"), ''), 'UNKNOWN'),
    "market" = coalesce(nullif(trim("market"), ''), 'UNKNOWN'),
    "language" = coalesce(nullif(trim("language"), ''), 'UNKNOWN'),
    "normalized_key" = lower(trim("manufacturer")) || '|' || lower(trim("model")) || '|' ||
      "model_year"::text || '|' || lower(coalesce(nullif(trim("engine_size"), ''), 'UNKNOWN')) || '|' ||
      lower(coalesce(nullif(trim("variant"), ''), 'UNKNOWN')) || '|' ||
      lower(coalesce(nullif(trim("market"), ''), 'UNKNOWN')) || '|' ||
      lower(coalesce(nullif(trim("language"), ''), 'UNKNOWN'));

ALTER TABLE "motorcycle_sources"
  ADD COLUMN IF NOT EXISTS "legal_use" text NOT NULL DEFAULT 'UNKNOWN';

ALTER TABLE "manufacturer_source_versions"
  ADD COLUMN IF NOT EXISTS "source_type" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "title" text NOT NULL DEFAULT 'Untitled source',
  ADD COLUMN IF NOT EXISTS "url" text,
  ADD COLUMN IF NOT EXISTS "document_url" text,
  ADD COLUMN IF NOT EXISTS "manufacturer" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "model" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "model_year" integer,
  ADD COLUMN IF NOT EXISTS "engine_size" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "variant" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "market" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "language" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "document_identifier" text,
  ADD COLUMN IF NOT EXISTS "provenance_type" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "legal_use" text NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "source_version" text;

UPDATE "manufacturer_source_versions" v
SET "source_type" = s."source_type", "title" = s."title", "url" = s."url",
    "document_url" = s."document_url", "manufacturer" = s."manufacturer",
    "model" = s."model", "model_year" = s."model_year",
    "engine_size" = coalesce(nullif(trim(s."engine_size"), ''), 'UNKNOWN'),
    "variant" = coalesce(nullif(trim(s."variant"), ''), 'UNKNOWN'),
    "market" = coalesce(nullif(trim(s."market"), ''), 'UNKNOWN'),
    "language" = coalesce(nullif(trim(s."language"), ''), 'UNKNOWN'),
    "document_identifier" = s."document_identifier", "provenance_type" = s."provenance_type",
    "legal_use" = s."legal_use"
FROM "motorcycle_sources" s
WHERE s."id" = v."source_id";

ALTER TABLE "manufacturer_facts"
  ADD COLUMN IF NOT EXISTS "evidence_level" text NOT NULL DEFAULT 'INSUFFICIENT_EVIDENCE';

-- Lifecycle is mutable, evidence snapshots are not.  The trigger still permits
-- retirement/supersession while preventing a historical citation from being
-- rewritten in place.
CREATE OR REPLACE FUNCTION prevent_manufacturer_version_snapshot_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.source_id IS DISTINCT FROM OLD.source_id
    OR NEW.source_type IS DISTINCT FROM OLD.source_type
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.url IS DISTINCT FROM OLD.url
    OR NEW.document_url IS DISTINCT FROM OLD.document_url
    OR NEW.manufacturer IS DISTINCT FROM OLD.manufacturer
    OR NEW.model IS DISTINCT FROM OLD.model
    OR NEW.model_year IS DISTINCT FROM OLD.model_year
    OR NEW.engine_size IS DISTINCT FROM OLD.engine_size
    OR NEW.variant IS DISTINCT FROM OLD.variant
    OR NEW.market IS DISTINCT FROM OLD.market
    OR NEW.language IS DISTINCT FROM OLD.language
    OR NEW.document_identifier IS DISTINCT FROM OLD.document_identifier
    OR NEW.provenance_type IS DISTINCT FROM OLD.provenance_type
    OR NEW.legal_use IS DISTINCT FROM OLD.legal_use
    OR NEW.source_version IS DISTINCT FROM OLD.source_version
    OR NEW.content_checksum IS DISTINCT FROM OLD.content_checksum
    OR NEW.checksum_algorithm IS DISTINCT FROM OLD.checksum_algorithm
    OR NEW.retrieved_at IS DISTINCT FROM OLD.retrieved_at
    OR NEW.effective_at IS DISTINCT FROM OLD.effective_at
    OR NEW.publication_date IS DISTINCT FROM OLD.publication_date
  THEN RAISE EXCEPTION 'manufacturer source version evidence is immutable' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS manufacturer_source_version_snapshot_immutable
  ON "manufacturer_source_versions";
CREATE TRIGGER manufacturer_source_version_snapshot_immutable
  BEFORE UPDATE ON "manufacturer_source_versions"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_version_snapshot_mutation();

CREATE OR REPLACE FUNCTION prevent_manufacturer_evidence_delete()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'manufacturer evidence is append-only' USING ERRCODE = '23000';
END $$;

DROP TRIGGER IF EXISTS manufacturer_source_version_delete_immutable
  ON "manufacturer_source_versions";
CREATE TRIGGER manufacturer_source_version_delete_immutable
  BEFORE DELETE ON "manufacturer_source_versions"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_evidence_delete();

CREATE OR REPLACE FUNCTION prevent_manufacturer_source_evidence_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.motorcycle_id IS DISTINCT FROM OLD.motorcycle_id
    OR NEW.source_type IS DISTINCT FROM OLD.source_type
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.url IS DISTINCT FROM OLD.url
    OR NEW.document_url IS DISTINCT FROM OLD.document_url
    OR NEW.manufacturer IS DISTINCT FROM OLD.manufacturer
    OR NEW.model IS DISTINCT FROM OLD.model
    OR NEW.model_year IS DISTINCT FROM OLD.model_year
    OR NEW.engine_size IS DISTINCT FROM OLD.engine_size
    OR NEW.variant IS DISTINCT FROM OLD.variant
    OR NEW.market IS DISTINCT FROM OLD.market
    OR NEW.language IS DISTINCT FROM OLD.language
    OR NEW.document_identifier IS DISTINCT FROM OLD.document_identifier
    OR NEW.publication_date IS DISTINCT FROM OLD.publication_date
    OR NEW.retrieved_at IS DISTINCT FROM OLD.retrieved_at
    OR NEW.provenance_type IS DISTINCT FROM OLD.provenance_type
    OR NEW.legal_use IS DISTINCT FROM OLD.legal_use
    OR NEW.content_checksum IS DISTINCT FROM OLD.content_checksum
    OR NEW.checksum_algorithm IS DISTINCT FROM OLD.checksum_algorithm
    OR NEW.verification_state IS DISTINCT FROM OLD.verification_state
    OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
    OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
  THEN RAISE EXCEPTION 'manufacturer source evidence is immutable' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS manufacturer_source_evidence_immutable
  ON "motorcycle_sources";
CREATE TRIGGER manufacturer_source_evidence_immutable
  BEFORE UPDATE ON "motorcycle_sources"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_source_evidence_mutation();
DROP TRIGGER IF EXISTS manufacturer_source_delete_immutable
  ON "motorcycle_sources";
CREATE TRIGGER manufacturer_source_delete_immutable
  BEFORE DELETE ON "motorcycle_sources"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_evidence_delete();

CREATE OR REPLACE FUNCTION prevent_manufacturer_child_evidence_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'manufacturer child evidence is append-only' USING ERRCODE = '23000';
END $$;

DROP TRIGGER IF EXISTS manufacturer_chunk_evidence_immutable
  ON "manufacturer_extracted_chunks";
CREATE TRIGGER manufacturer_chunk_evidence_immutable
  BEFORE UPDATE OR DELETE ON "manufacturer_extracted_chunks"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_child_evidence_mutation();
DROP TRIGGER IF EXISTS manufacturer_fact_evidence_immutable
  ON "manufacturer_facts";
CREATE TRIGGER manufacturer_fact_evidence_immutable
  BEFORE UPDATE OR DELETE ON "manufacturer_facts"
  FOR EACH ROW EXECUTE FUNCTION prevent_manufacturer_child_evidence_mutation();
