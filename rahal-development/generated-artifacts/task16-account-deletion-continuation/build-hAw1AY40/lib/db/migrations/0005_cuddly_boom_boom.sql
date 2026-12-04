CREATE TABLE "manufacturer_extracted_chunks" (
	"id" text PRIMARY KEY NOT NULL,
	"source_version_id" text NOT NULL,
	"chunk_index" integer NOT NULL,
	"text" text NOT NULL,
	"heading" text,
	"page_number" integer,
	"start_offset" integer,
	"end_offset" integer,
	"verification_state" text DEFAULT 'SYSTEM_EXTRACTED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "manufacturer_extracted_chunks_index_check" CHECK ("manufacturer_extracted_chunks"."chunk_index" >= 0),
	CONSTRAINT "manufacturer_extracted_chunks_page_check" CHECK ("manufacturer_extracted_chunks"."page_number" is null or "manufacturer_extracted_chunks"."page_number" > 0),
	CONSTRAINT "manufacturer_extracted_chunks_offsets_check" CHECK ("manufacturer_extracted_chunks"."start_offset" is null or "manufacturer_extracted_chunks"."end_offset" is null or ("manufacturer_extracted_chunks"."start_offset" >= 0 and "manufacturer_extracted_chunks"."end_offset" >= "manufacturer_extracted_chunks"."start_offset")),
	CONSTRAINT "manufacturer_extracted_chunks_verification_state_check" CHECK ("manufacturer_extracted_chunks"."verification_state" in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED'))
);
--> statement-breakpoint
CREATE TABLE "manufacturer_fact_conflicts" (
	"id" text PRIMARY KEY NOT NULL,
	"fact_id" text NOT NULL,
	"conflicting_fact_id" text NOT NULL,
	"conflict_type" text DEFAULT 'VALUE_DISAGREEMENT' NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"resolution_fact_id" text,
	"rationale" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "manufacturer_fact_conflicts_distinct_check" CHECK ("manufacturer_fact_conflicts"."fact_id" <> "manufacturer_fact_conflicts"."conflicting_fact_id"),
	CONSTRAINT "manufacturer_fact_conflicts_type_check" CHECK ("manufacturer_fact_conflicts"."conflict_type" in ('VALUE_DISAGREEMENT', 'APPLICABILITY_DISAGREEMENT', 'VERSION_DISAGREEMENT')),
	CONSTRAINT "manufacturer_fact_conflicts_status_check" CHECK ("manufacturer_fact_conflicts"."status" in ('OPEN', 'ACKNOWLEDGED', 'RESOLVED'))
);
--> statement-breakpoint
CREATE TABLE "manufacturer_facts" (
	"id" text PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"source_version_id" text NOT NULL,
	"source_chunk_id" text,
	"fact_type" text NOT NULL,
	"applicability" jsonb NOT NULL,
	"value_text" text,
	"value_numeric" numeric(20, 8),
	"value_json" jsonb,
	"unit" text,
	"source_excerpt" text,
	"confidence" numeric(5, 4),
	"verification_state" text DEFAULT 'UNVERIFIED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "manufacturer_facts_value_check" CHECK ("manufacturer_facts"."value_text" is not null or "manufacturer_facts"."value_numeric" is not null or "manufacturer_facts"."value_json" is not null),
	CONSTRAINT "manufacturer_facts_applicability_object_check" CHECK (jsonb_typeof("manufacturer_facts"."applicability") = 'object' and "manufacturer_facts"."applicability" ? 'manufacturer' and "manufacturer_facts"."applicability" ? 'model' and "manufacturer_facts"."applicability" ? 'modelYear' and "manufacturer_facts"."applicability" ? 'engineSize' and "manufacturer_facts"."applicability" ? 'variant' and "manufacturer_facts"."applicability" ? 'market' and "manufacturer_facts"."applicability" ? 'language'),
	CONSTRAINT "manufacturer_facts_confidence_check" CHECK ("manufacturer_facts"."confidence" is null or ("manufacturer_facts"."confidence" >= 0 and "manufacturer_facts"."confidence" <= 1)),
	CONSTRAINT "manufacturer_facts_verification_state_check" CHECK ("manufacturer_facts"."verification_state" in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED'))
);
--> statement-breakpoint
CREATE TABLE "manufacturer_source_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"version_number" integer NOT NULL,
	"content_checksum" text NOT NULL,
	"checksum_algorithm" text DEFAULT 'SHA256' NOT NULL,
	"retrieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"effective_at" timestamp with time zone,
	"superseded_at" timestamp with time zone,
	"publication_date" timestamp with time zone,
	"storage_key" text,
	"content_size_bytes" bigint,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"verification_state" text DEFAULT 'UNVERIFIED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "manufacturer_source_versions_number_check" CHECK ("manufacturer_source_versions"."version_number" > 0),
	CONSTRAINT "manufacturer_source_versions_checksum_check" CHECK ("manufacturer_source_versions"."content_checksum" ~ '^[A-Fa-f0-9]{64}$'),
	CONSTRAINT "manufacturer_source_versions_checksum_algorithm_check" CHECK ("manufacturer_source_versions"."checksum_algorithm" = 'SHA256'),
	CONSTRAINT "manufacturer_source_versions_content_size_check" CHECK ("manufacturer_source_versions"."content_size_bytes" is null or "manufacturer_source_versions"."content_size_bytes" >= 0),
	CONSTRAINT "manufacturer_source_versions_status_check" CHECK ("manufacturer_source_versions"."status" in ('ACTIVE', 'SUPERSEDED', 'RETIRED')),
	CONSTRAINT "manufacturer_source_versions_verification_state_check" CHECK ("manufacturer_source_versions"."verification_state" in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED')),
	CONSTRAINT "manufacturer_source_versions_dates_check" CHECK ("manufacturer_source_versions"."superseded_at" is null or "manufacturer_source_versions"."effective_at" is null or "manufacturer_source_versions"."superseded_at" >= "manufacturer_source_versions"."effective_at")
);
--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ALTER COLUMN "motorcycle_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "manufacturer" text;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "model" text;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "model_year" integer;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "engine_size" text;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "variant" text;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "market" text DEFAULT 'UNKNOWN' NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "language" text DEFAULT 'UNKNOWN' NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "document_identifier" text;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "publication_date" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "retrieved_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "provenance_type" text DEFAULT 'UNKNOWN' NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "content_checksum" text;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "checksum_algorithm" text DEFAULT 'SHA256' NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "status" text DEFAULT 'ACTIVE' NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "verification_state" text DEFAULT 'UNVERIFIED' NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "motorcycle_sources" s
SET "manufacturer" = m."manufacturer",
    "model" = m."model",
    "model_year" = m."model_year",
    "retrieved_at" = s."created_at",
    "provenance_type" = 'LEGACY_IMPORT',
    "verification_state" = 'UNVERIFIED',
    "is_verified" = false,
    "verified_at" = null,
    "updated_at" = s."created_at"
FROM "motorcycles" m
WHERE m."id" = s."motorcycle_id";--> statement-breakpoint
UPDATE "motorcycle_sources"
SET "manufacturer" = 'UNKNOWN',
    "model" = 'UNKNOWN',
    "model_year" = null,
    "retrieved_at" = "created_at",
    "provenance_type" = 'LEGACY_IMPORT',
    "verification_state" = 'UNVERIFIED',
    "is_verified" = false,
    "verified_at" = null,
    "updated_at" = "created_at"
WHERE "motorcycle_id" is null;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ALTER COLUMN "manufacturer" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ALTER COLUMN "model" SET NOT NULL;--> statement-breakpoint
UPDATE "motorcycle_sources"
SET "document_identifier" = COALESCE("document_identifier", "url"),
    "url" = null
WHERE "url" is not null AND "url" !~ '^https?://';--> statement-breakpoint
UPDATE "motorcycle_sources"
SET "document_identifier" = COALESCE("document_identifier", "document_url"),
    "document_url" = null
WHERE "document_url" is not null AND "document_url" !~ '^https?://';--> statement-breakpoint
UPDATE "motorcycle_sources"
SET "source_type" = 'UNKNOWN'
WHERE "source_type" not in ('OWNER_MANUAL', 'SERVICE_MANUAL', 'OFFICIAL_CATALOG', 'OFFICIAL_SPECIFICATION', 'OFFICIAL_SERVICE_DOCUMENT', 'OFFICIAL_WEB_PAGE', 'UNKNOWN');--> statement-breakpoint
ALTER TABLE "manufacturer_extracted_chunks" ADD CONSTRAINT "manufacturer_extracted_chunks_source_version_id_manufacturer_source_versions_id_fk" FOREIGN KEY ("source_version_id") REFERENCES "public"."manufacturer_source_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_fact_conflicts" ADD CONSTRAINT "manufacturer_fact_conflicts_fact_id_manufacturer_facts_id_fk" FOREIGN KEY ("fact_id") REFERENCES "public"."manufacturer_facts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_fact_conflicts" ADD CONSTRAINT "manufacturer_fact_conflicts_conflicting_fact_id_manufacturer_facts_id_fk" FOREIGN KEY ("conflicting_fact_id") REFERENCES "public"."manufacturer_facts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_fact_conflicts" ADD CONSTRAINT "manufacturer_fact_conflicts_resolution_fact_id_manufacturer_facts_id_fk" FOREIGN KEY ("resolution_fact_id") REFERENCES "public"."manufacturer_facts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_facts" ADD CONSTRAINT "manufacturer_facts_source_id_motorcycle_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."motorcycle_sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_facts" ADD CONSTRAINT "manufacturer_facts_source_version_id_manufacturer_source_versions_id_fk" FOREIGN KEY ("source_version_id") REFERENCES "public"."manufacturer_source_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_facts" ADD CONSTRAINT "manufacturer_facts_source_chunk_id_manufacturer_extracted_chunks_id_fk" FOREIGN KEY ("source_chunk_id") REFERENCES "public"."manufacturer_extracted_chunks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manufacturer_source_versions" ADD CONSTRAINT "manufacturer_source_versions_source_id_motorcycle_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."motorcycle_sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "manufacturer_extracted_chunks_version_index_unique" ON "manufacturer_extracted_chunks" USING btree ("source_version_id","chunk_index");--> statement-breakpoint
CREATE INDEX "manufacturer_extracted_chunks_version_page_idx" ON "manufacturer_extracted_chunks" USING btree ("source_version_id","page_number");--> statement-breakpoint
CREATE UNIQUE INDEX "manufacturer_fact_conflicts_pair_unique" ON "manufacturer_fact_conflicts" USING btree ("fact_id","conflicting_fact_id");--> statement-breakpoint
CREATE INDEX "manufacturer_fact_conflicts_status_idx" ON "manufacturer_fact_conflicts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "manufacturer_facts_applicability_idx" ON "manufacturer_facts" USING btree ("fact_type","source_id");--> statement-breakpoint
CREATE INDEX "manufacturer_facts_source_version_idx" ON "manufacturer_facts" USING btree ("source_version_id");--> statement-breakpoint
CREATE UNIQUE INDEX "manufacturer_source_versions_source_number_unique" ON "manufacturer_source_versions" USING btree ("source_id","version_number");--> statement-breakpoint
CREATE UNIQUE INDEX "manufacturer_source_versions_source_checksum_unique" ON "manufacturer_source_versions" USING btree ("source_id","content_checksum");--> statement-breakpoint
CREATE INDEX "manufacturer_source_versions_source_status_idx" ON "manufacturer_source_versions" USING btree ("source_id","status");--> statement-breakpoint
CREATE INDEX "motorcycle_sources_applicability_idx" ON "motorcycle_sources" USING btree ("manufacturer","model","model_year","market","variant");--> statement-breakpoint
CREATE INDEX "motorcycle_sources_status_idx" ON "motorcycle_sources" USING btree ("status","verification_state");--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_sources_manufacturer_checksum_unique" ON "motorcycle_sources" USING btree ("manufacturer","content_checksum");--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_model_year_check" CHECK ("motorcycle_sources"."model_year" between 1885 and 2200);--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_identity_text_check" CHECK (length(trim("motorcycle_sources"."manufacturer")) > 0 and length(trim("motorcycle_sources"."model")) > 0 and length(trim("motorcycle_sources"."language")) > 0);--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_url_check" CHECK ("motorcycle_sources"."url" is null or "motorcycle_sources"."url" ~ '^https?://');--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_document_url_check" CHECK ("motorcycle_sources"."document_url" is null or "motorcycle_sources"."document_url" ~ '^https?://');--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_url_provenance_check" CHECK ("motorcycle_sources"."provenance_type" <> 'URL_RETRIEVED' or "motorcycle_sources"."url" is not null or "motorcycle_sources"."document_url" is not null);--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_checksum_check" CHECK ("motorcycle_sources"."content_checksum" is null or "motorcycle_sources"."content_checksum" ~ '^[A-Fa-f0-9]{64}$');--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_source_status_check" CHECK ("motorcycle_sources"."status" in ('ACTIVE', 'SUPERSEDED', 'RETIRED'));--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_source_type_check" CHECK ("motorcycle_sources"."source_type" in ('OWNER_MANUAL', 'SERVICE_MANUAL', 'OFFICIAL_CATALOG', 'OFFICIAL_SPECIFICATION', 'OFFICIAL_SERVICE_DOCUMENT', 'OFFICIAL_WEB_PAGE', 'UNKNOWN'));--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_provenance_type_check" CHECK ("motorcycle_sources"."provenance_type" in ('URL_RETRIEVED', 'MANUAL_UPLOAD', 'MANUFACTURER_PORTAL', 'LEGACY_IMPORT', 'UNKNOWN'));--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_verification_state_check" CHECK ("motorcycle_sources"."verification_state" in ('UNVERIFIED', 'VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED', 'SYSTEM_EXTRACTED'));--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_verified_consistency_check" CHECK ("motorcycle_sources"."is_verified" = false or "motorcycle_sources"."verification_state" in ('VERIFIED', 'OFFICIAL_SOURCE', 'MANUALLY_VERIFIED'));--> statement-breakpoint
CREATE FUNCTION "validate_motorcycle_source_applicability"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE motorcycle_row record;
BEGIN
  IF NEW.motorcycle_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT manufacturer, model, model_year, engine_size INTO motorcycle_row
  FROM motorcycles WHERE id = NEW.motorcycle_id;
  IF motorcycle_row.manufacturer IS NULL
     OR NEW.manufacturer <> motorcycle_row.manufacturer
     OR NEW.model <> motorcycle_row.model
     OR NEW.model_year <> motorcycle_row.model_year THEN
    RAISE EXCEPTION 'Manufacturer source applicability must exactly match its motorcycle identity';
  END IF;
  IF COALESCE(NEW.engine_size, 'UNKNOWN') <> COALESCE(motorcycle_row.engine_size, 'UNKNOWN')
     OR COALESCE(NEW.variant, 'UNKNOWN') <> 'UNKNOWN'
     OR NEW.market <> 'UNKNOWN'
     OR NEW.language <> 'UNKNOWN' THEN
    RAISE EXCEPTION 'Linked manufacturer source optional applicability must use UNKNOWN when motorcycle identity is unknown';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "motorcycle_sources_applicability_trigger"
BEFORE INSERT OR UPDATE OF motorcycle_id, manufacturer, model, model_year, engine_size, variant, market, language
ON "motorcycle_sources"
FOR EACH ROW EXECUTE FUNCTION "validate_motorcycle_source_applicability"();--> statement-breakpoint
CREATE FUNCTION "validate_manufacturer_fact_provenance"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE version_source_id text;
DECLARE chunk_version_id text;
DECLARE source_row record;
BEGIN
  SELECT source_id INTO version_source_id
  FROM manufacturer_source_versions WHERE id = NEW.source_version_id;
  IF version_source_id IS NULL OR version_source_id <> NEW.source_id THEN
    RAISE EXCEPTION 'Manufacturer fact source and source version must refer to the same source';
  END IF;
  IF NEW.source_chunk_id IS NOT NULL THEN
    SELECT source_version_id INTO chunk_version_id
    FROM manufacturer_extracted_chunks WHERE id = NEW.source_chunk_id;
    IF chunk_version_id IS NULL OR chunk_version_id <> NEW.source_version_id THEN
      RAISE EXCEPTION 'Manufacturer fact chunk must refer to its source version';
    END IF;
  END IF;
  SELECT manufacturer, model, model_year, engine_size, variant, market, language
    INTO source_row FROM motorcycle_sources WHERE id = NEW.source_id;
  IF source_row.manufacturer IS NULL
     OR NEW.applicability->>'manufacturer' <> source_row.manufacturer
     OR NEW.applicability->>'model' <> source_row.model
     OR NEW.applicability->>'modelYear' IS DISTINCT FROM COALESCE(source_row.model_year::text, 'UNKNOWN')
     OR NEW.applicability->>'engineSize' IS DISTINCT FROM COALESCE(source_row.engine_size, 'UNKNOWN')
     OR NEW.applicability->>'variant' IS DISTINCT FROM COALESCE(source_row.variant, 'UNKNOWN')
     OR NEW.applicability->>'market' IS DISTINCT FROM COALESCE(source_row.market, 'UNKNOWN')
     OR NEW.applicability->>'language' IS DISTINCT FROM COALESCE(source_row.language, 'UNKNOWN') THEN
    RAISE EXCEPTION 'Manufacturer fact applicability must exactly match its source';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "manufacturer_facts_provenance_trigger"
BEFORE INSERT OR UPDATE OF source_id, source_version_id, source_chunk_id, applicability
ON "manufacturer_facts"
FOR EACH ROW EXECUTE FUNCTION "validate_manufacturer_fact_provenance"();
--> statement-breakpoint
CREATE FUNCTION "validate_manufacturer_source_verification"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.verification_state IN ('OFFICIAL_SOURCE', 'VERIFIED') AND
     (NEW.provenance_type NOT IN ('URL_RETRIEVED', 'MANUFACTURER_PORTAL')
      OR (NEW.url IS NULL AND NEW.document_url IS NULL)) THEN
    RAISE EXCEPTION 'Verified or official sources require URL_RETRIEVED or MANUFACTURER_PORTAL provenance with a locator';
  END IF;
  IF NEW.verification_state = 'MANUALLY_VERIFIED' AND NEW.provenance_type <> 'MANUAL_UPLOAD' THEN
    RAISE EXCEPTION 'Manually verified sources require MANUAL_UPLOAD provenance';
  END IF;
  IF NEW.provenance_type IN ('LEGACY_IMPORT', 'UNKNOWN')
     AND NEW.verification_state IN ('OFFICIAL_SOURCE', 'VERIFIED', 'MANUALLY_VERIFIED') THEN
    RAISE EXCEPTION 'Legacy or unknown provenance cannot claim verification';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "motorcycle_sources_verification_trigger"
BEFORE INSERT OR UPDATE OF provenance_type, url, document_url, verification_state
ON "motorcycle_sources"
FOR EACH ROW EXECUTE FUNCTION "validate_manufacturer_source_verification"();--> statement-breakpoint
CREATE FUNCTION "prevent_manufacturer_source_evidence_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Manufacturer sources are retained and cannot be deleted';
  END IF;
  IF ROW(
       NEW.id, NEW.motorcycle_id, NEW.source_type, NEW.title, NEW.url,
       NEW.document_url, NEW.manufacturer, NEW.model, NEW.model_year,
       NEW.engine_size, NEW.variant, NEW.market, NEW.language,
       NEW.document_identifier, NEW.publication_date, NEW.retrieved_at,
       NEW.provenance_type, NEW.content_checksum, NEW.checksum_algorithm,
       NEW.verification_state, NEW.is_verified, NEW.verified_at, NEW.created_at
     ) IS DISTINCT FROM ROW(
       OLD.id, OLD.motorcycle_id, OLD.source_type, OLD.title, OLD.url,
       OLD.document_url, OLD.manufacturer, OLD.model, OLD.model_year,
       OLD.engine_size, OLD.variant, OLD.market, OLD.language,
       OLD.document_identifier, OLD.publication_date, OLD.retrieved_at,
       OLD.provenance_type, OLD.content_checksum, OLD.checksum_algorithm,
       OLD.verification_state, OLD.is_verified, OLD.verified_at, OLD.created_at
     ) THEN
    RAISE EXCEPTION 'Only manufacturer source lifecycle status and updatedAt may change';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "motorcycle_sources_append_only_trigger"
BEFORE UPDATE OR DELETE ON "motorcycle_sources"
FOR EACH ROW EXECUTE FUNCTION "prevent_manufacturer_source_evidence_mutation"();--> statement-breakpoint
CREATE FUNCTION "validate_manufacturer_child_verification"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE parent_state text;
DECLARE version_state text;
BEGIN
  IF TG_TABLE_NAME = 'manufacturer_source_versions' THEN
    SELECT verification_state INTO parent_state FROM motorcycle_sources WHERE id = NEW.source_id;
  ELSIF TG_TABLE_NAME = 'manufacturer_extracted_chunks' THEN
    SELECT s.verification_state, v.verification_state INTO parent_state, version_state
    FROM manufacturer_source_versions v JOIN motorcycle_sources s ON s.id = v.source_id
    WHERE v.id = NEW.source_version_id;
  ELSE
    SELECT s.verification_state, v.verification_state INTO parent_state, version_state
    FROM manufacturer_source_versions v JOIN motorcycle_sources s ON s.id = v.source_id
    WHERE v.id = NEW.source_version_id AND s.id = NEW.source_id;
  END IF;
  IF TG_TABLE_NAME = 'manufacturer_source_versions' THEN
    version_state := parent_state;
  END IF;
  IF NEW.verification_state = 'OFFICIAL_SOURCE' AND (parent_state <> 'OFFICIAL_SOURCE' OR version_state <> 'OFFICIAL_SOURCE') THEN
    RAISE EXCEPTION 'Official child verification requires an official source';
  ELSIF NEW.verification_state = 'VERIFIED' AND (parent_state NOT IN ('OFFICIAL_SOURCE', 'VERIFIED') OR version_state NOT IN ('OFFICIAL_SOURCE', 'VERIFIED')) THEN
    RAISE EXCEPTION 'Verified child requires a verified or official source';
  ELSIF NEW.verification_state = 'MANUALLY_VERIFIED' AND (parent_state <> 'MANUALLY_VERIFIED' OR version_state <> 'MANUALLY_VERIFIED') THEN
    RAISE EXCEPTION 'Manually verified child requires a manually verified source';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "manufacturer_source_versions_verification_trigger"
BEFORE INSERT OR UPDATE OF source_id, verification_state ON "manufacturer_source_versions"
FOR EACH ROW EXECUTE FUNCTION "validate_manufacturer_child_verification"();--> statement-breakpoint
CREATE TRIGGER "manufacturer_extracted_chunks_verification_trigger"
BEFORE INSERT OR UPDATE OF source_version_id, verification_state ON "manufacturer_extracted_chunks"
FOR EACH ROW EXECUTE FUNCTION "validate_manufacturer_child_verification"();--> statement-breakpoint
CREATE TRIGGER "manufacturer_facts_verification_trigger"
BEFORE INSERT OR UPDATE OF source_id, source_version_id, verification_state ON "manufacturer_facts"
FOR EACH ROW EXECUTE FUNCTION "validate_manufacturer_child_verification"();
--> statement-breakpoint
CREATE FUNCTION "prevent_manufacturer_source_version_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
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
     OR NEW.verification_state <> OLD.verification_state
     OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'Only source version lifecycle status and supersededAt may change';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "manufacturer_source_versions_append_only_trigger"
BEFORE UPDATE OR DELETE ON "manufacturer_source_versions"
FOR EACH ROW EXECUTE FUNCTION "prevent_manufacturer_source_version_mutation"();--> statement-breakpoint
CREATE FUNCTION "prevent_manufacturer_fact_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Manufacturer facts are immutable';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "manufacturer_facts_append_only_trigger"
BEFORE UPDATE OR DELETE ON "manufacturer_facts"
FOR EACH ROW EXECUTE FUNCTION "prevent_manufacturer_fact_mutation"();