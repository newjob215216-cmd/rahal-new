CREATE TABLE IF NOT EXISTS "motorcycle_configurations" (
  "id" text PRIMARY KEY NOT NULL,
  "manufacturer" text NOT NULL,
  "model" text NOT NULL,
  "model_year" integer NOT NULL,
  "variant" text DEFAULT 'UNKNOWN' NOT NULL,
  "market" text DEFAULT 'UNKNOWN' NOT NULL,
  "normalized_key" text NOT NULL,
  "supported" boolean DEFAULT true NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_configurations_year_check" CHECK ("motorcycle_configurations"."model_year" between 1885 and 2200)
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_configurations_normalized_key_unique" ON "motorcycle_configurations" ("normalized_key");
CREATE INDEX IF NOT EXISTS "motorcycle_configurations_catalog_idx" ON "motorcycle_configurations" ("manufacturer","model","model_year");
ALTER TABLE "motorcycles" ADD COLUMN IF NOT EXISTS "configuration_id" text REFERENCES "motorcycle_configurations"("id") ON DELETE SET NULL;
ALTER TABLE "motorcycles" ADD COLUMN IF NOT EXISTS "identity_type" text DEFAULT 'LEGACY_FREEFORM' NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'motorcycles_identity_type_check') THEN
    ALTER TABLE "motorcycles" ADD CONSTRAINT "motorcycles_identity_type_check" CHECK ("identity_type" in ('CATALOG','LEGACY_FREEFORM'));
  END IF;
END $$;
CREATE TABLE IF NOT EXISTS "motorcycle_knowledge_profiles" (
  "id" text PRIMARY KEY NOT NULL, "configuration_id" text NOT NULL REFERENCES "motorcycle_configurations"("id") ON DELETE CASCADE,
  "status" text DEFAULT 'PENDING' NOT NULL, "profile_version" integer DEFAULT 1 NOT NULL,
  "verified_at" timestamptz, "facts" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL, "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_knowledge_profiles_status_check" CHECK ("status" in ('PENDING','VERIFIED','STALE','NOT_YET_SUPPORTED'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_knowledge_profiles_configuration_unique" ON "motorcycle_knowledge_profiles" ("configuration_id");
CREATE TABLE IF NOT EXISTS "motorcycle_knowledge_profile_sources" (
  "profile_id" text NOT NULL REFERENCES "motorcycle_knowledge_profiles"("id") ON DELETE CASCADE,
  "source_id" text NOT NULL REFERENCES "motorcycle_sources"("id") ON DELETE RESTRICT,
  "applicability" jsonb DEFAULT '{}'::jsonb NOT NULL, "is_primary" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_knowledge_profile_sources_unique" ON "motorcycle_knowledge_profile_sources" ("profile_id","source_id");
CREATE TABLE IF NOT EXISTS "motorcycle_knowledge_aggregates" (
  "id" text PRIMARY KEY NOT NULL, "configuration_id" text NOT NULL REFERENCES "motorcycle_configurations"("id") ON DELETE CASCADE,
  "aggregate_type" text NOT NULL, "sample_size" integer NOT NULL, "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "suppressed" boolean DEFAULT true NOT NULL, "created_at" timestamptz DEFAULT now() NOT NULL, "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_knowledge_aggregates_sample_check" CHECK ("sample_size" >= 0),
  CONSTRAINT "motorcycle_knowledge_aggregates_suppression_check" CHECK ("suppressed" = true OR "sample_size" >= 5)
);
CREATE INDEX IF NOT EXISTS "motorcycle_knowledge_aggregates_configuration_idx" ON "motorcycle_knowledge_aggregates" ("configuration_id","aggregate_type");
ALTER TABLE "manufacturer_facts" ADD COLUMN IF NOT EXISTS "evidence_layer" text DEFAULT 'MANUFACTURER_VERIFIED' NOT NULL;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'manufacturer_facts_evidence_layer_check') THEN
    ALTER TABLE "manufacturer_facts" ADD CONSTRAINT "manufacturer_facts_evidence_layer_check" CHECK ("evidence_layer" in ('MANUFACTURER_VERIFIED','WORKSHOP_VERIFIED','DOCUMENT_VERIFIED','OWNER_REPORTED','RAHAL_DERIVED','COMMUNITY_INSIGHT','GENERAL_KNOWLEDGE'));
  END IF;
END $$;