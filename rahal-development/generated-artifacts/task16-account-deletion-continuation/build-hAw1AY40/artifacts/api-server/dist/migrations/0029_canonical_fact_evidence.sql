-- Canonical evidence vocabulary. Legacy evidenceLayer values are mapped once;
-- evidenceLevel is authoritative for all new writes and retrieval.
ALTER TABLE manufacturer_facts DISABLE TRIGGER manufacturer_fact_evidence_immutable;
ALTER TABLE manufacturer_facts DISABLE TRIGGER manufacturer_facts_append_only_trigger;
UPDATE manufacturer_facts SET evidence_level = CASE evidence_layer
  WHEN 'MANUFACTURER_VERIFIED' THEN 'MANUFACTURER_PRIMARY'
  WHEN 'DOCUMENT_VERIFIED' THEN 'DOCUMENTARY'
  WHEN 'WORKSHOP_VERIFIED' THEN 'WORKSHOP_VERIFIED'
  WHEN 'RAHAL_DERIVED' THEN 'DERIVED'
  WHEN 'GENERAL_KNOWLEDGE' THEN 'GENERAL'
  WHEN 'OWNER_REPORTED' THEN 'GENERAL'
  WHEN 'COMMUNITY_INSIGHT' THEN 'GENERAL'
  ELSE coalesce(nullif(evidence_level, ''), 'INSUFFICIENT_EVIDENCE')
END
WHERE evidence_layer IS NOT NULL;
UPDATE manufacturer_facts SET evidence_layer = evidence_level;
ALTER TABLE manufacturer_facts ENABLE TRIGGER manufacturer_fact_evidence_immutable;
ALTER TABLE manufacturer_facts ENABLE TRIGGER manufacturer_facts_append_only_trigger;
ALTER TABLE manufacturer_facts ALTER COLUMN evidence_layer SET DEFAULT 'GENERAL';
ALTER TABLE manufacturer_facts DROP CONSTRAINT IF EXISTS manufacturer_facts_evidence_layer_check;
ALTER TABLE manufacturer_facts DROP CONSTRAINT IF EXISTS manufacturer_facts_evidence_level_check;
ALTER TABLE manufacturer_facts ADD CONSTRAINT manufacturer_facts_evidence_layer_check
  CHECK (evidence_layer in ('MANUFACTURER_PRIMARY','MANUFACTURER_SECONDARY','DOCUMENTARY','WORKSHOP_VERIFIED','DERIVED','GENERAL','INSUFFICIENT_EVIDENCE'));
ALTER TABLE manufacturer_facts ADD CONSTRAINT manufacturer_facts_evidence_level_check
  CHECK (evidence_level in ('MANUFACTURER_PRIMARY','MANUFACTURER_SECONDARY','DOCUMENTARY','WORKSHOP_VERIFIED','DERIVED','GENERAL','INSUFFICIENT_EVIDENCE'));
ALTER TABLE manufacturer_facts DROP CONSTRAINT IF EXISTS manufacturer_facts_evidence_columns_match_check;
ALTER TABLE manufacturer_facts ADD CONSTRAINT manufacturer_facts_evidence_columns_match_check
  CHECK (evidence_layer = evidence_level);

-- Verification is an auditable review decision, not a rewrite of source
-- identity or content. Keep every other evidence field immutable.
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
  THEN RAISE EXCEPTION 'manufacturer source evidence is immutable' USING ERRCODE = '23000';
  END IF;
  IF NEW.verification_state IN ('OFFICIAL_SOURCE','VERIFIED')
    AND (NEW.provenance_type NOT IN ('URL_RETRIEVED','MANUFACTURER_PORTAL')
      OR coalesce(NEW.url, NEW.document_url) IS NULL)
  THEN RAISE EXCEPTION 'verified source requires official provenance and locator' USING ERRCODE = '23514';
  END IF;
  IF NEW.verification_state = 'MANUALLY_VERIFIED' AND NEW.provenance_type <> 'MANUAL_UPLOAD'
  THEN RAISE EXCEPTION 'manual verification requires manual upload provenance' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION prevent_manufacturer_source_version_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Manufacturer source versions are append-only';
  END IF;
  IF NEW.id <> OLD.id
     OR NEW.source_id <> OLD.source_id
     OR NEW.version_number <> OLD.version_number
     OR NEW.content_checksum <> OLD.content_checksum
     OR NEW.checksum_algorithm <> OLD.checksum_algorithm
     OR NEW.retrieved_at <> OLD.retrieved_at
     OR NEW.effective_at IS DISTINCT FROM OLD.effective_at
     OR NEW.publication_date IS DISTINCT FROM OLD.publication_date
     OR NEW.storage_key IS DISTINCT FROM OLD.storage_key
     OR NEW.content_size_bytes IS DISTINCT FROM OLD.content_size_bytes
     OR NEW.created_at <> OLD.created_at
  THEN RAISE EXCEPTION 'Manufacturer source version evidence is immutable' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;