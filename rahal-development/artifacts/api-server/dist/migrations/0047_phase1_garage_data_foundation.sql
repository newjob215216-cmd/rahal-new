ALTER TABLE "private_upload_claims"
  ADD COLUMN IF NOT EXISTS "declared_name" text,
  ADD COLUMN IF NOT EXISTS "declared_size" bigint,
  ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "actual_size" bigint,
  ADD COLUMN IF NOT EXISTS "detected_mime_type" text,
  ADD COLUMN IF NOT EXISTS "checksum" text,
  ADD COLUMN IF NOT EXISTS "provider_generation" text,
  ADD COLUMN IF NOT EXISTS "completed_at" timestamptz;
ALTER TABLE "motorcycles" ADD COLUMN IF NOT EXISTS "description" text;
UPDATE "private_upload_claims"
SET "status" = CASE WHEN "consumed_at" IS NOT NULL THEN 'CONSUMED' ELSE 'PENDING' END
WHERE "status" IS NULL OR "status" = 'PENDING';
ALTER TABLE "private_upload_claims"
  DROP CONSTRAINT IF EXISTS "upload_claim_status_check",
  DROP CONSTRAINT IF EXISTS "upload_claim_declared_size_check",
  DROP CONSTRAINT IF EXISTS "upload_claim_actual_size_check",
  DROP CONSTRAINT IF EXISTS "upload_claim_checksum_check";
ALTER TABLE "private_upload_claims"
  ADD CONSTRAINT "upload_claim_status_check" CHECK ("status" IN ('PENDING', 'COMPLETED', 'CONSUMED', 'EXPIRED', 'REJECTED')),
  ADD CONSTRAINT "upload_claim_declared_size_check" CHECK ("declared_size" IS NULL OR "declared_size" > 0),
  ADD CONSTRAINT "upload_claim_actual_size_check" CHECK ("actual_size" IS NULL OR "actual_size" > 0),
  ADD CONSTRAINT "upload_claim_checksum_check" CHECK ("checksum" IS NULL OR "checksum" ~ '^[A-Fa-f0-9]{64}$');

CREATE TABLE IF NOT EXISTS "motorcycle_profile_change_events" (
  "id" text PRIMARY KEY NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "actor_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "field_name" text NOT NULL,
  "before_value" text,
  "after_value" text,
  "reason" text,
  "revision" integer NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_profile_change_events_field_check" CHECK ("field_name" IN ('nickname', 'color', 'description', 'vin', 'plateNumber', 'photoAsset')),
  CONSTRAINT "motorcycle_profile_change_events_revision_check" CHECK ("revision" > 0)
);
CREATE INDEX IF NOT EXISTS "motorcycle_profile_change_events_motorcycle_idx" ON "motorcycle_profile_change_events" ("motorcycle_id", "created_at");
CREATE INDEX IF NOT EXISTS "motorcycle_profile_change_events_owner_idx" ON "motorcycle_profile_change_events" ("owner_id", "created_at");

CREATE TABLE IF NOT EXISTS "motorcycle_evidence" (
  "id" text PRIMARY KEY NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "evidence_type" text NOT NULL,
  "title" text,
  "notes" text,
  "source" text NOT NULL DEFAULT 'UNKNOWN',
  "confidence" text NOT NULL DEFAULT 'UNKNOWN',
  "origin_event_id" text,
  "created_by" text NOT NULL REFERENCES "rahal_users"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_evidence_type_check" CHECK ("evidence_type" IN ('OWNER_REPORTED', 'SYSTEM_TRACKED', 'DOCUMENT_PROVIDED', 'WORKSHOP_VERIFIED', 'MANUFACTURER_VERIFIED', 'MIXED_EVIDENCE', 'UNKNOWN')),
  CONSTRAINT "motorcycle_evidence_confidence_check" CHECK ("confidence" IN ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'))
);
CREATE INDEX IF NOT EXISTS "motorcycle_evidence_motorcycle_idx" ON "motorcycle_evidence" ("motorcycle_id", "created_at");
CREATE INDEX IF NOT EXISTS "motorcycle_evidence_owner_idx" ON "motorcycle_evidence" ("owner_id", "created_at");

CREATE TABLE IF NOT EXISTS "motorcycle_mileage_events" (
  "id" text PRIMARY KEY NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "mileage" numeric(12,1) NOT NULL,
  "source" text NOT NULL,
  "provenance" text NOT NULL DEFAULT 'UNKNOWN',
  "evidence_id" text REFERENCES "motorcycle_evidence"("id") ON DELETE SET NULL,
  "origin_event_id" text,
  "operation_id" text NOT NULL,
  "operation_hash" text NOT NULL,
  "recorded_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_mileage_events_nonnegative_check" CHECK ("mileage" >= 0),
  CONSTRAINT "motorcycle_mileage_events_source_check" CHECK ("source" IN ('INITIAL_OWNER_REPORTED', 'SYSTEM_TRACKED', 'MANUAL_ENTRY', 'MAINTENANCE_RECORD', 'DOCUMENTED', 'WORKSHOP_CONFIRMED', 'CORRECTED', 'UNKNOWN')),
  CONSTRAINT "motorcycle_mileage_events_provenance_check" CHECK ("provenance" IN ('OWNER_REPORTED', 'SYSTEM_TRACKED', 'DOCUMENT_PROVIDED', 'WORKSHOP_VERIFIED', 'MANUFACTURER_VERIFIED', 'MIXED_EVIDENCE', 'UNKNOWN', 'LEGACY'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_mileage_events_operation_unique" ON "motorcycle_mileage_events" ("owner_id", "operation_id");
CREATE INDEX IF NOT EXISTS "motorcycle_mileage_events_motorcycle_idx" ON "motorcycle_mileage_events" ("motorcycle_id", "recorded_at");
CREATE INDEX IF NOT EXISTS "motorcycle_mileage_events_owner_idx" ON "motorcycle_mileage_events" ("owner_id", "created_at");

CREATE TABLE IF NOT EXISTS "motorcycle_mileage_corrections" (
  "id" text PRIMARY KEY NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "previous_mileage" numeric(12,1) NOT NULL,
  "corrected_mileage" numeric(12,1) NOT NULL,
  "reason" text NOT NULL,
  "source" text NOT NULL DEFAULT 'UNKNOWN',
  "evidence_id" text REFERENCES "motorcycle_evidence"("id") ON DELETE SET NULL,
  "origin_event_id" text,
  "operation_id" text NOT NULL,
  "operation_hash" text NOT NULL,
  "revision" integer NOT NULL DEFAULT 1,
  "status" text NOT NULL DEFAULT 'PENDING',
  "created_by" text NOT NULL REFERENCES "rahal_users"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_mileage_corrections_previous_nonnegative_check" CHECK ("previous_mileage" >= 0),
  CONSTRAINT "motorcycle_mileage_corrections_corrected_nonnegative_check" CHECK ("corrected_mileage" >= 0),
  CONSTRAINT "motorcycle_mileage_corrections_status_check" CHECK ("status" = 'PENDING')
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_mileage_corrections_operation_unique" ON "motorcycle_mileage_corrections" ("owner_id", "operation_id");
CREATE INDEX IF NOT EXISTS "motorcycle_mileage_corrections_motorcycle_idx" ON "motorcycle_mileage_corrections" ("motorcycle_id", "created_at");

CREATE TABLE IF NOT EXISTS "motorcycle_evidence_links" (
  "id" text PRIMARY KEY NOT NULL,
  "evidence_id" text NOT NULL REFERENCES "motorcycle_evidence"("id") ON DELETE CASCADE,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "entity_type" text NOT NULL,
  "entity_id" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_evidence_links_unique" UNIQUE ("evidence_id", "entity_type", "entity_id")
);
CREATE INDEX IF NOT EXISTS "motorcycle_evidence_links_entity_idx" ON "motorcycle_evidence_links" ("motorcycle_id", "entity_type", "entity_id");

CREATE TABLE IF NOT EXISTS "motorcycle_assets" (
  "id" text PRIMARY KEY NOT NULL,
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "upload_claim_id" text REFERENCES "private_upload_claims"("id") ON DELETE SET NULL,
  "operation_id" text NOT NULL,
  "operation_hash" text NOT NULL,
  "kind" text NOT NULL,
  "object_path" text NOT NULL UNIQUE,
  "requested_mime_type" text,
  "detected_mime_type" text,
  "declared_size" bigint,
  "actual_size" bigint,
  "checksum" text,
  "provider_generation" text,
  "status" text NOT NULL DEFAULT 'ACTIVE',
  "is_primary" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "replaced_at" timestamptz,
  "removed_at" timestamptz,
  "retention_until" timestamptz,
  CONSTRAINT "motorcycle_assets_kind_check" CHECK ("kind" IN ('PHOTO', 'DOCUMENT')),
  CONSTRAINT "motorcycle_assets_status_check" CHECK ("status" IN ('PENDING', 'ACTIVE', 'REPLACED', 'REMOVED', 'REJECTED')),
  CONSTRAINT "motorcycle_assets_private_path_check" CHECK ("object_path" ~ '^/objects/uploads/[A-Za-z0-9_-]+$'),
  CONSTRAINT "motorcycle_assets_size_check" CHECK ("declared_size" IS NULL OR "declared_size" > 0),
  CONSTRAINT "motorcycle_assets_actual_size_check" CHECK ("actual_size" IS NULL OR "actual_size" > 0),
  CONSTRAINT "motorcycle_assets_checksum_check" CHECK ("checksum" IS NULL OR "checksum" ~ '^[A-Fa-f0-9]{64}$')
);
CREATE INDEX IF NOT EXISTS "motorcycle_assets_owner_motorcycle_idx" ON "motorcycle_assets" ("owner_id", "motorcycle_id");
CREATE INDEX IF NOT EXISTS "motorcycle_assets_lifecycle_idx" ON "motorcycle_assets" ("status", "retention_until");
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_assets_operation_unique" ON "motorcycle_assets" ("owner_id", "operation_id");
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_assets_one_primary_photo_unique"
  ON "motorcycle_assets" ("motorcycle_id")
  WHERE "kind" = 'PHOTO' AND "is_primary" = true AND "status" = 'ACTIVE';

CREATE OR REPLACE FUNCTION "rahal_validate_foundation_scope"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE bike_owner text; evidence_bike text; evidence_owner text;
BEGIN
  SELECT owner_id INTO bike_owner FROM motorcycles WHERE id = NEW.motorcycle_id;
  IF bike_owner IS NULL OR bike_owner <> NEW.owner_id THEN
    RAISE EXCEPTION 'Foundation owner and motorcycle scope mismatch' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME IN ('motorcycle_mileage_events', 'motorcycle_mileage_corrections') AND (to_jsonb(NEW)->>'evidence_id') IS NOT NULL THEN
    SELECT motorcycle_id, owner_id INTO evidence_bike, evidence_owner FROM motorcycle_evidence WHERE id = (to_jsonb(NEW)->>'evidence_id');
    IF evidence_bike IS NULL OR evidence_bike <> NEW.motorcycle_id OR evidence_owner <> NEW.owner_id THEN
      RAISE EXCEPTION 'Mileage evidence scope mismatch' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF TG_TABLE_NAME = 'motorcycle_evidence_links' THEN
    SELECT motorcycle_id, owner_id INTO evidence_bike, evidence_owner FROM motorcycle_evidence WHERE id = NEW.evidence_id;
    IF evidence_bike IS NULL OR evidence_bike <> NEW.motorcycle_id OR evidence_owner <> NEW.owner_id THEN
      RAISE EXCEPTION 'Evidence link scope mismatch' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS "motorcycle_evidence_scope" ON "motorcycle_evidence";
CREATE TRIGGER "motorcycle_evidence_scope" BEFORE INSERT OR UPDATE ON "motorcycle_evidence" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_foundation_scope"();
DROP TRIGGER IF EXISTS "motorcycle_mileage_event_scope" ON "motorcycle_mileage_events";
CREATE TRIGGER "motorcycle_mileage_event_scope" BEFORE INSERT OR UPDATE ON "motorcycle_mileage_events" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_foundation_scope"();
DROP TRIGGER IF EXISTS "motorcycle_mileage_correction_scope" ON "motorcycle_mileage_corrections";
CREATE TRIGGER "motorcycle_mileage_correction_scope" BEFORE INSERT OR UPDATE ON "motorcycle_mileage_corrections" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_foundation_scope"();
DROP TRIGGER IF EXISTS "motorcycle_asset_scope" ON "motorcycle_assets";
CREATE TRIGGER "motorcycle_asset_scope" BEFORE INSERT OR UPDATE ON "motorcycle_assets" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_foundation_scope"();

CREATE OR REPLACE FUNCTION "rahal_reject_foundation_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('rahal.foundation_purge', true) = 'on' THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  RAISE EXCEPTION 'Append-only foundation record: % on %', TG_OP, TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$;
DROP TRIGGER IF EXISTS "motorcycle_mileage_events_append_only" ON "motorcycle_mileage_events";
CREATE TRIGGER "motorcycle_mileage_events_append_only" BEFORE UPDATE OR DELETE ON "motorcycle_mileage_events" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_foundation_mutation"();
DROP TRIGGER IF EXISTS "motorcycle_mileage_corrections_append_only" ON "motorcycle_mileage_corrections";
CREATE TRIGGER "motorcycle_mileage_corrections_append_only" BEFORE UPDATE OR DELETE ON "motorcycle_mileage_corrections" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_foundation_mutation"();
DROP TRIGGER IF EXISTS "motorcycle_profile_change_events_append_only" ON "motorcycle_profile_change_events";
CREATE TRIGGER "motorcycle_profile_change_events_append_only" BEFORE UPDATE OR DELETE ON "motorcycle_profile_change_events" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_foundation_mutation"();
DROP TRIGGER IF EXISTS "motorcycle_evidence_append_only" ON "motorcycle_evidence";
CREATE TRIGGER "motorcycle_evidence_append_only" BEFORE UPDATE OR DELETE ON "motorcycle_evidence" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_foundation_mutation"();

INSERT INTO "motorcycle_evidence" ("id", "motorcycle_id", "owner_id", "evidence_type", "title", "source", "confidence", "created_by")
SELECT 'legacy-mileage-evidence-' || m."id", m."id", m."owner_id", 'UNKNOWN', 'Legacy mileage record', 'LEGACY', 'UNKNOWN', m."owner_id"
FROM "motorcycles" m
WHERE NOT EXISTS (
  SELECT 1 FROM "motorcycle_evidence" e WHERE e."id" = 'legacy-mileage-evidence-' || m."id"
);

INSERT INTO "motorcycle_mileage_events" ("id", "motorcycle_id", "owner_id", "mileage", "source", "provenance", "evidence_id", "origin_event_id", "operation_id", "operation_hash", "recorded_at")
SELECT 'legacy-mileage-event-' || m."id", m."id", m."owner_id", m."current_mileage", 'UNKNOWN', 'LEGACY',
       'legacy-mileage-evidence-' || m."id", NULL, 'legacy-mileage-' || m."id", md5('legacy-mileage-' || m."id"), m."created_at"
FROM "motorcycles" m
WHERE NOT EXISTS (
  SELECT 1 FROM "motorcycle_mileage_events" e WHERE e."id" = 'legacy-mileage-event-' || m."id"
);

INSERT INTO "motorcycle_assets" ("id", "owner_id", "motorcycle_id", "kind", "object_path", "operation_id", "operation_hash", "requested_mime_type", "status", "is_primary")
SELECT 'legacy-photo-' || md5(m."id" || ':' || m."image_url"), m."owner_id", m."id", 'PHOTO', m."image_url", 'legacy-photo-' || m."id", md5('legacy-photo-' || m."id"), NULL, 'ACTIVE', true
FROM "motorcycles" m
WHERE m."image_url" ~ '^/objects/uploads/[A-Za-z0-9_-]+$'
  AND NOT EXISTS (SELECT 1 FROM "motorcycle_assets" a WHERE a."object_path" = m."image_url")
ON CONFLICT ("object_path") DO NOTHING;

INSERT INTO "motorcycle_assets" ("id", "owner_id", "motorcycle_id", "kind", "object_path", "operation_id", "operation_hash", "requested_mime_type", "status", "is_primary")
SELECT 'legacy-document-' || md5(d."id" || ':' || d."storage_key"), m."owner_id", d."motorcycle_id", 'DOCUMENT', d."storage_key", 'legacy-document-' || d."id", md5('legacy-document-' || d."id"), d."mime_type", 'ACTIVE', false
FROM "motorcycle_documents" d
JOIN "motorcycles" m ON m."id" = d."motorcycle_id"
WHERE d."storage_key" ~ '^/objects/uploads/[A-Za-z0-9_-]+$'
  AND NOT EXISTS (SELECT 1 FROM "motorcycle_assets" a WHERE a."object_path" = d."storage_key")
ON CONFLICT ("object_path") DO NOTHING;

INSERT INTO "motorcycle_assets" ("id", "owner_id", "motorcycle_id", "kind", "object_path", "operation_id", "operation_hash", "status", "is_primary")
SELECT 'legacy-part-photo-' || md5(p."id" || ':' || p."photo_url"), m."owner_id", p."motorcycle_id", 'PHOTO', p."photo_url", 'legacy-part-photo-' || p."id", md5('legacy-part-photo-' || p."id"), 'ACTIVE', false
FROM "parts" p
JOIN "motorcycles" m ON m."id" = p."motorcycle_id"
WHERE p."photo_url" ~ '^/objects/uploads/[A-Za-z0-9_-]+$'
  AND NOT EXISTS (SELECT 1 FROM "motorcycle_assets" a WHERE a."object_path" = p."photo_url")
ON CONFLICT ("object_path") DO NOTHING;

INSERT INTO "motorcycle_assets" ("id", "owner_id", "motorcycle_id", "kind", "object_path", "operation_id", "operation_hash", "status", "is_primary")
SELECT 'legacy-receipt-' || md5(r."id" || ':' || r."receipt_url"), m."owner_id", r."motorcycle_id", 'DOCUMENT', r."receipt_url", 'legacy-receipt-' || r."id", md5('legacy-receipt-' || r."id"), 'ACTIVE', false
FROM "maintenance_records" r
JOIN "motorcycles" m ON m."id" = r."motorcycle_id"
WHERE r."receipt_url" ~ '^/objects/uploads/[A-Za-z0-9_-]+$'
  AND NOT EXISTS (SELECT 1 FROM "motorcycle_assets" a WHERE a."object_path" = r."receipt_url")
ON CONFLICT ("object_path") DO NOTHING;