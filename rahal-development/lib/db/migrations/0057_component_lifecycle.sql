CREATE TABLE IF NOT EXISTS "component_types" (
  "id" text PRIMARY KEY NOT NULL,
  "type_key" text NOT NULL,
  "display_name" text NOT NULL,
  "description" text,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_component_types_key_check" CHECK ("type_key" ~ '^[a-z][a-z0-9_.-]{0,99}$'),
  CONSTRAINT "motorcycle_component_types_name_check" CHECK (length(trim("display_name")) > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_component_types_key_unique" ON "component_types" ("type_key");

CREATE OR REPLACE FUNCTION "rahal_component_profile_data_valid"(data jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE parameter jsonb; nested jsonb;
BEGIN
  IF jsonb_typeof(data) IS DISTINCT FROM 'object'
     OR jsonb_typeof(data->'schemaVersion') IS DISTINCT FROM 'number'
     OR data->>'schemaVersion' <> '1'
     OR jsonb_typeof(data->'parameters') IS DISTINCT FROM 'array'
     OR jsonb_array_length(data->'parameters') > 64 THEN
    RETURN false;
  END IF;
  FOR parameter IN SELECT value FROM jsonb_array_elements(data->'parameters') LOOP
    IF jsonb_typeof(parameter) IS DISTINCT FROM 'object'
       OR coalesce(parameter->>'key', '') !~ '^[a-z][a-z0-9_.-]{0,99}$'
       OR jsonb_typeof(parameter->'unit') IS DISTINCT FROM 'string' OR length(trim(coalesce(parameter->>'unit', ''))) = 0
       OR jsonb_typeof(parameter->'input') IS DISTINCT FROM 'object'
       OR coalesce(parameter->'input'->>'type', '') NOT IN ('number', 'integer', 'boolean', 'string', 'enum')
       OR jsonb_typeof(parameter->'input'->'required') IS DISTINCT FROM 'boolean'
       OR (parameter->'input'->>'type' = 'enum' AND
           (jsonb_typeof(parameter->'input'->'allowedValues') IS DISTINCT FROM 'array'
            OR jsonb_array_length(parameter->'input'->'allowedValues') = 0))
       OR (parameter->'input' ? 'allowedValues' AND jsonb_typeof(parameter->'input'->'allowedValues') IS DISTINCT FROM 'array')
       OR NOT (parameter ? 'baseline')
       OR jsonb_typeof(parameter->'evidenceRequirements') IS DISTINCT FROM 'array'
       OR jsonb_array_length(parameter->'evidenceRequirements') > 32
       OR jsonb_typeof(parameter->'uncertainty') IS DISTINCT FROM 'object'
       OR coalesce(parameter->'uncertainty'->>'kind', '') = ''
       OR jsonb_typeof(parameter->'sourceRefs') IS DISTINCT FROM 'array'
       OR jsonb_array_length(parameter->'sourceRefs') > 32
       OR jsonb_typeof(parameter->'overridePolicy') IS DISTINCT FROM 'object'
       OR jsonb_typeof(parameter->'overridePolicy'->'allowed') IS DISTINCT FROM 'boolean'
       OR jsonb_typeof(parameter->'overridePolicy'->'maxOverrides') IS DISTINCT FROM 'number'
       OR coalesce((parameter->'overridePolicy'->>'maxOverrides')::numeric, -1) NOT BETWEEN 0 AND 32
       OR trunc(coalesce((parameter->'overridePolicy'->>'maxOverrides')::numeric, -1)) <> coalesce((parameter->'overridePolicy'->>'maxOverrides')::numeric, -1)
       OR jsonb_typeof(parameter->'overridePolicy'->'reasonRequired') IS DISTINCT FROM 'boolean' THEN
      RETURN false;
    END IF;
    IF parameter->'overridePolicy'->>'allowed' = 'true'
       AND (parameter->'overridePolicy'->>'maxOverrides')::integer = 0 THEN RETURN false; END IF;
    IF (parameter->'input' ? 'minimum' AND jsonb_typeof(parameter->'input'->'minimum') IS DISTINCT FROM 'number')
       OR (parameter->'input' ? 'maximum' AND jsonb_typeof(parameter->'input'->'maximum') IS DISTINCT FROM 'number')
       OR (parameter->'input' ? 'minimum' AND parameter->'input' ? 'maximum'
           AND (parameter->'input'->>'minimum')::numeric > (parameter->'input'->>'maximum')::numeric) THEN
      RETURN false;
    END IF;
    IF parameter->'input' ? 'allowedValues' THEN
      FOR nested IN SELECT value FROM jsonb_array_elements(parameter->'input'->'allowedValues') LOOP
        IF jsonb_typeof(nested) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
      END LOOP;
    END IF;
    FOR nested IN SELECT value FROM jsonb_array_elements(parameter->'evidenceRequirements') LOOP
      IF jsonb_typeof(nested) IS DISTINCT FROM 'object'
         OR coalesce(nested->>'evidenceType', '') = ''
         OR jsonb_typeof(nested->'required') IS DISTINCT FROM 'boolean'
         OR (nested ? 'minimumConfidence' AND nested->>'minimumConfidence' NOT IN ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN')) THEN
        RETURN false;
      END IF;
    END LOOP;
    FOR nested IN SELECT value FROM jsonb_array_elements(parameter->'sourceRefs') LOOP
      IF jsonb_typeof(nested) IS DISTINCT FROM 'object'
         OR coalesce(nested->>'sourceId', '') = ''
         OR (nested ? 'versionId' AND jsonb_typeof(nested->'versionId') IS DISTINCT FROM 'string')
         OR (nested ? 'reference' AND jsonb_typeof(nested->'reference') IS DISTINCT FROM 'string') THEN
        RETURN false;
      END IF;
    END LOOP;
    IF (parameter->'uncertainty' ? 'value' AND jsonb_typeof(parameter->'uncertainty'->'value') IS DISTINCT FROM 'number')
       OR (parameter->'uncertainty' ? 'unit' AND jsonb_typeof(parameter->'uncertainty'->'unit') IS DISTINCT FROM 'string')
       OR (parameter->'uncertainty' ? 'notes' AND jsonb_typeof(parameter->'uncertainty'->'notes') IS DISTINCT FROM 'string') THEN
      RETURN false;
    END IF;
  END LOOP;
  IF (SELECT count(DISTINCT value->>'key') FROM jsonb_array_elements(data->'parameters') AS p(value))
       <> jsonb_array_length(data->'parameters') THEN
    RETURN false;
  END IF;
  RETURN true;
END;
$$;

CREATE TABLE IF NOT EXISTS "component_profiles" (
  "id" text PRIMARY KEY NOT NULL,
  "component_type_id" text NOT NULL REFERENCES "component_types"("id") ON DELETE RESTRICT,
  "profile_key" text NOT NULL,
  "version_number" integer NOT NULL,
  "profile_data" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_component_profiles_key_check" CHECK ("profile_key" ~ '^[a-z][a-z0-9_.-]{0,99}$'),
  CONSTRAINT "motorcycle_component_profiles_version_check" CHECK ("version_number" > 0),
  CONSTRAINT "motorcycle_component_profiles_data_check" CHECK ("rahal_component_profile_data_valid"("profile_data"))
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_component_profiles_key_version_unique"
  ON "component_profiles" ("component_type_id", "profile_key", "version_number");
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_component_profiles_type_id_unique"
  ON "component_profiles" ("component_type_id", "id");
CREATE INDEX IF NOT EXISTS "motorcycle_component_profiles_key_idx"
  ON "component_profiles" ("profile_key", "version_number");

CREATE OR REPLACE FUNCTION "rahal_component_overrides_valid"(profile_id text, overrides jsonb, override_reason text) RETURNS boolean
LANGUAGE plpgsql STABLE AS $$
DECLARE stored_profile_data jsonb; parameter jsonb; override_key text; override_value jsonb; override_count integer;
        override_max integer; input_type text; minimum_value numeric; maximum_value numeric;
BEGIN
  IF jsonb_typeof(overrides) IS DISTINCT FROM 'object' OR pg_column_size(overrides) > 16384 THEN RETURN false; END IF;
  override_count := (SELECT count(*) FROM jsonb_object_keys(overrides));
  IF override_count > 32 THEN RETURN false; END IF;
  IF profile_id IS NULL THEN RETURN override_count = 0 AND coalesce(override_reason, '') = ''; END IF;
  SELECT cp."profile_data" INTO stored_profile_data FROM "component_profiles" cp WHERE cp."id" = profile_id;
  IF stored_profile_data IS NULL THEN RETURN false; END IF;
  FOR override_key IN SELECT jsonb_object_keys(overrides) LOOP
    override_value := overrides->override_key;
    SELECT value INTO parameter FROM jsonb_array_elements(stored_profile_data->'parameters') AS p(value)
      WHERE value->>'key' = override_key;
    IF parameter IS NULL OR parameter->'overridePolicy'->>'allowed' <> 'true' THEN
      RETURN false;
    END IF;
    override_max := (parameter->'overridePolicy'->>'maxOverrides')::integer;
    IF override_max < 1 THEN RETURN false; END IF;
    input_type := parameter->'input'->>'type';
    IF input_type IN ('number', 'integer') THEN
      IF jsonb_typeof(override_value) IS DISTINCT FROM 'number' THEN RETURN false; END IF;
      IF input_type = 'integer' AND trunc((override_value #>> '{}')::numeric) <> (override_value #>> '{}')::numeric THEN RETURN false; END IF;
      minimum_value := nullif(parameter->'input'->>'minimum', '')::numeric;
      maximum_value := nullif(parameter->'input'->>'maximum', '')::numeric;
      IF minimum_value IS NOT NULL AND (override_value #>> '{}')::numeric < minimum_value THEN RETURN false; END IF;
      IF maximum_value IS NOT NULL AND (override_value #>> '{}')::numeric > maximum_value THEN RETURN false; END IF;
    ELSIF input_type = 'boolean' AND jsonb_typeof(override_value) IS DISTINCT FROM 'boolean' THEN
      RETURN false;
    ELSIF input_type IN ('string', 'enum') THEN
      IF jsonb_typeof(override_value) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
      IF input_type = 'enum' AND NOT (parameter->'input'->'allowedValues' ? (override_value #>> '{}')) THEN RETURN false; END IF;
    END IF;
    IF parameter->'overridePolicy'->>'reasonRequired' = 'true' AND length(trim(coalesce(override_reason, ''))) = 0 THEN
      RETURN false;
    END IF;
  END LOOP;
  RETURN true;
END;
$$;

CREATE TABLE IF NOT EXISTS "configuration_component_profiles" (
  "id" text PRIMARY KEY NOT NULL,
  "configuration_id" text NOT NULL REFERENCES "motorcycle_configurations"("id") ON DELETE CASCADE,
  "component_type_id" text NOT NULL REFERENCES "component_types"("id") ON DELETE RESTRICT,
  "component_profile_id" text NOT NULL,
  "slot_key" text NOT NULL DEFAULT 'default',
  "assignment_source" text NOT NULL,
  "parameter_override" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "parameter_override_reason" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "configuration_component_profiles_profile_type_fk"
    FOREIGN KEY ("component_type_id", "component_profile_id")
    REFERENCES "component_profiles"("component_type_id", "id") ON DELETE RESTRICT,
  CONSTRAINT "configuration_component_profiles_slot_check" CHECK ("slot_key" ~ '^[a-zA-Z0-9_.-]{1,100}$'),
  CONSTRAINT "configuration_component_profiles_source_check" CHECK (length(trim("assignment_source")) > 0),
  CONSTRAINT "configuration_component_profiles_override_check" CHECK (jsonb_typeof("parameter_override") = 'object' AND pg_column_size("parameter_override") <= 16384),
  CONSTRAINT "configuration_component_profiles_unique" UNIQUE ("configuration_id", "component_type_id", "slot_key")
);
CREATE INDEX IF NOT EXISTS "configuration_component_profiles_profile_idx"
  ON "configuration_component_profiles" ("component_profile_id");

CREATE OR REPLACE FUNCTION "rahal_validate_configuration_component_profile"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE stored_profile_data jsonb;
BEGIN
  SELECT cp."profile_data" INTO stored_profile_data FROM "component_profiles" cp
    WHERE cp."id" = NEW."component_profile_id" AND cp."component_type_id" = NEW."component_type_id";
  IF stored_profile_data IS NULL OR NOT "rahal_component_overrides_valid"(NEW."component_profile_id", NEW."parameter_override", NEW."parameter_override_reason") THEN
    RAISE EXCEPTION 'Invalid or unbounded component profile override' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "configuration_component_profiles_validate"
  BEFORE INSERT OR UPDATE ON "configuration_component_profiles"
  FOR EACH ROW EXECUTE FUNCTION "rahal_validate_configuration_component_profile"();

CREATE TABLE IF NOT EXISTS "motorcycle_components" (
  "id" text PRIMARY KEY NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id") ON DELETE RESTRICT,
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE RESTRICT,
  "ownership_epoch" text NOT NULL,
  "configuration_id" text REFERENCES "motorcycle_configurations"("id") ON DELETE RESTRICT,
  "component_type_id" text NOT NULL REFERENCES "component_types"("id") ON DELETE RESTRICT,
  "component_profile_id" text,
  "profile_version_snapshot" integer,
  "slot_key" text NOT NULL DEFAULT 'default',
  "state" text NOT NULL DEFAULT 'STAGED',
  "fitment_status" text NOT NULL DEFAULT 'UNCONFIRMED',
  "provenance" text NOT NULL DEFAULT 'OWNER_REPORTED',
  "source" text NOT NULL,
  "is_oem" boolean,
  "brand" text,
  "part_number" text,
  "maintenance_record_id" text REFERENCES "maintenance_records"("id") ON DELETE RESTRICT,
  "parameter_override" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "parameter_override_reason" text,
  "serial_number" text,
  "installed_at" timestamptz,
  "installed_mileage" numeric(12,1),
  "removed_at" timestamptz,
  "removed_mileage" numeric(12,1),
  "revision" integer NOT NULL DEFAULT 1,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "motorcycle_component_instances_ownership_epoch_fk"
    FOREIGN KEY ("ownership_epoch", "motorcycle_id")
    REFERENCES "motorcycle_ownerships"("id", "motorcycle_id") ON DELETE RESTRICT,
  CONSTRAINT "motorcycle_components_profile_type_fk"
    FOREIGN KEY ("component_type_id", "component_profile_id")
    REFERENCES "component_profiles"("component_type_id", "id") ON DELETE RESTRICT,
  CONSTRAINT "motorcycle_component_instances_slot_check" CHECK ("slot_key" ~ '^[a-zA-Z0-9_.-]{1,100}$'),
  CONSTRAINT "motorcycle_component_instances_mileage_check" CHECK ("installed_mileage" IS NULL OR "installed_mileage" >= 0),
  CONSTRAINT "motorcycle_components_state_check" CHECK ("state" IN ('STAGED', 'CURRENT', 'REMOVED')),
  CONSTRAINT "motorcycle_components_current_install_date_check" CHECK ("state" <> 'CURRENT' OR "installed_at" IS NOT NULL),
  CONSTRAINT "motorcycle_components_fitment_status_check" CHECK ("fitment_status" IN ('CONFIRMED', 'UNCONFIRMED', 'INCOMPATIBLE', 'NOT_APPLICABLE')),
  CONSTRAINT "motorcycle_components_provenance_check" CHECK ("provenance" IN ('OWNER_REPORTED', 'SYSTEM_TRACKED', 'DOCUMENT_PROVIDED', 'WORKSHOP_VERIFIED', 'MANUFACTURER_VERIFIED', 'UNKNOWN')),
  CONSTRAINT "motorcycle_components_source_check" CHECK (length(trim("source")) > 0),
  CONSTRAINT "motorcycle_components_profile_version_check" CHECK (("component_profile_id" IS NULL AND "profile_version_snapshot" IS NULL) OR ("component_profile_id" IS NOT NULL AND "profile_version_snapshot" > 0)),
  CONSTRAINT "motorcycle_components_removed_mileage_check" CHECK ("removed_mileage" IS NULL OR "removed_mileage" >= 0),
  CONSTRAINT "motorcycle_components_removed_state_check" CHECK (("state" = 'REMOVED') = ("removed_at" IS NOT NULL)),
  CONSTRAINT "motorcycle_components_date_order_check" CHECK ("removed_at" IS NULL OR "installed_at" IS NULL OR "removed_at" >= "installed_at"),
  CONSTRAINT "motorcycle_components_mileage_order_check" CHECK ("removed_mileage" IS NULL OR "installed_mileage" IS NULL OR "removed_mileage" >= "installed_mileage"),
  CONSTRAINT "motorcycle_components_revision_check" CHECK ("revision" > 0),
  CONSTRAINT "motorcycle_components_override_check" CHECK (jsonb_typeof("parameter_override") = 'object' AND pg_column_size("parameter_override") <= 16384),
  CONSTRAINT "motorcycle_component_instances_profile_config_check" CHECK ("component_profile_id" IS NULL OR "configuration_id" IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_components_id_motorcycle_unique"
  ON "motorcycle_components" ("id", "motorcycle_id");
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_components_id_scope_unique"
  ON "motorcycle_components" ("id", "motorcycle_id", "owner_id");
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_components_one_current_slot_unique"
  ON "motorcycle_components" ("motorcycle_id", "slot_key") WHERE "state" = 'CURRENT';
CREATE INDEX IF NOT EXISTS "motorcycle_component_instances_motorcycle_idx"
  ON "motorcycle_components" ("motorcycle_id", "created_at");
CREATE INDEX IF NOT EXISTS "motorcycle_component_instances_owner_idx"
  ON "motorcycle_components" ("owner_id", "created_at");

CREATE TABLE IF NOT EXISTS "component_transitions" (
  "id" text PRIMARY KEY NOT NULL,
  "component_instance_id" text NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id") ON DELETE RESTRICT,
  "owner_id" text REFERENCES "rahal_users"("id") ON DELETE SET NULL,
  "ownership_epoch" text,
  "sequence_number" integer NOT NULL,
  "operation" text NOT NULL,
  "state_key" text NOT NULL,
  "related_component_id" text,
  "operation_id" text,
  "operation_hash" text,
  "before_revision" integer NOT NULL,
  "after_revision" integer NOT NULL,
  "before_values" jsonb NOT NULL,
  "after_values" jsonb NOT NULL,
  "effective_at" timestamptz NOT NULL,
  "effective_mileage" numeric(12,1),
  "evidence_ids" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "details" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "actor_id" text REFERENCES "rahal_users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "component_transitions_instance_scope_fk"
    FOREIGN KEY ("component_instance_id", "motorcycle_id")
    REFERENCES "motorcycle_components"("id", "motorcycle_id") ON DELETE RESTRICT,
  CONSTRAINT "component_transitions_ownership_epoch_fk"
    FOREIGN KEY ("ownership_epoch", "motorcycle_id")
    REFERENCES "motorcycle_ownerships"("id", "motorcycle_id") ON DELETE RESTRICT,
  CONSTRAINT "component_transitions_related_component_fk"
    FOREIGN KEY ("related_component_id", "motorcycle_id")
    REFERENCES "motorcycle_components"("id", "motorcycle_id") ON DELETE RESTRICT,
  CONSTRAINT "component_transitions_sequence_check" CHECK ("sequence_number" > 0),
  CONSTRAINT "component_transitions_revision_check" CHECK ("before_revision" >= 0 AND "after_revision" = "before_revision" + 1),
  CONSTRAINT "component_transitions_operation_identity_check" CHECK (("operation_id" IS NULL AND "operation_hash" IS NULL) OR (length(trim("operation_id")) > 0 AND "operation_hash" ~ '^[A-Fa-f0-9]{64}$')),
  CONSTRAINT "component_transitions_before_after_check" CHECK (jsonb_typeof("before_values") = 'object' AND jsonb_typeof("after_values") = 'object'),
  CONSTRAINT "component_transitions_evidence_ids_check" CHECK (jsonb_typeof("evidence_ids") = 'array'),
  CONSTRAINT "component_transitions_operation_check" CHECK ("operation" IN ('CREATE', 'ACTIVATE', 'REMOVE', 'REPLACE')),
  CONSTRAINT "component_transitions_replace_check" CHECK (("operation" = 'REPLACE') = ("related_component_id" IS NOT NULL)),
  CONSTRAINT "component_transitions_state_key_check" CHECK ("state_key" ~ '^[a-z][a-z0-9_.-]{0,99}$'),
  CONSTRAINT "component_transitions_mileage_check" CHECK ("effective_mileage" IS NULL OR "effective_mileage" >= 0),
  CONSTRAINT "component_transitions_details_check" CHECK (jsonb_typeof("details") = 'object'),
  CONSTRAINT "component_transitions_related_distinct_check" CHECK ("related_component_id" IS NULL OR "related_component_id" <> "component_instance_id"),
  CONSTRAINT "component_transitions_sequence_unique" UNIQUE ("component_instance_id", "sequence_number")
);
CREATE INDEX IF NOT EXISTS "component_transitions_motorcycle_idx"
  ON "component_transitions" ("motorcycle_id", "effective_at");
CREATE UNIQUE INDEX IF NOT EXISTS "component_transitions_operation_unique"
  ON "component_transitions" ("motorcycle_id", "operation_id");

CREATE TABLE IF NOT EXISTS "component_evidence_links" (
  "id" text PRIMARY KEY NOT NULL,
  "component_instance_id" text NOT NULL,
  "evidence_id" text NOT NULL REFERENCES "motorcycle_evidence"("id") ON DELETE RESTRICT,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id") ON DELETE RESTRICT,
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE RESTRICT,
  "ownership_epoch" text NOT NULL,
  "created_by" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE RESTRICT,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "component_evidence_links_instance_scope_fk"
    FOREIGN KEY ("component_instance_id", "motorcycle_id")
    REFERENCES "motorcycle_components"("id", "motorcycle_id") ON DELETE RESTRICT,
  CONSTRAINT "component_evidence_links_ownership_epoch_fk"
    FOREIGN KEY ("ownership_epoch", "motorcycle_id")
    REFERENCES "motorcycle_ownerships"("id", "motorcycle_id") ON DELETE RESTRICT,
  CONSTRAINT "component_evidence_links_unique" UNIQUE ("component_instance_id", "evidence_id")
);
CREATE INDEX IF NOT EXISTS "component_evidence_links_evidence_idx" ON "component_evidence_links" ("evidence_id");
CREATE INDEX IF NOT EXISTS "component_evidence_links_scope_idx"
  ON "component_evidence_links" ("motorcycle_id", "owner_id", "component_instance_id");

CREATE OR REPLACE FUNCTION "rahal_component_instance_snapshot"(instance "motorcycle_components") RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_object(
    'ownerId', ($1)."owner_id",
    'ownershipEpoch', ($1)."ownership_epoch",
    'configurationId', ($1)."configuration_id",
    'componentTypeId', ($1)."component_type_id",
    'componentProfileId', ($1)."component_profile_id",
    'profileVersionSnapshot', ($1)."profile_version_snapshot",
    'slotKey', ($1)."slot_key",
    'state', ($1)."state",
    'fitmentStatus', ($1)."fitment_status",
    'provenance', ($1)."provenance",
    'source', ($1)."source",
    'isOem', ($1)."is_oem",
    'brand', ($1)."brand",
    'partNumber', ($1)."part_number",
    'maintenanceRecordId', ($1)."maintenance_record_id",
    'parameterOverride', ($1)."parameter_override",
    'parameterOverrideReason', ($1)."parameter_override_reason",
    'serialNumber', ($1)."serial_number",
    'installedAt', ($1)."installed_at",
    'installedMileage', ($1)."installed_mileage",
    'removedAt', ($1)."removed_at",
    'removedMileage', ($1)."removed_mileage",
    'revision', ($1)."revision"
  )
$$;

CREATE OR REPLACE FUNCTION "rahal_validate_component_scope"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  bike_owner text;
  bike_configuration text;
  ownership_owner text;
  evidence_motorcycle text;
  evidence_owner text;
  profile_version integer;
  existing_instance "motorcycle_components"%ROWTYPE;
  setting_transition text;
BEGIN
  SELECT "owner_id", "configuration_id" INTO bike_owner, bike_configuration
    FROM "motorcycles" WHERE "id" = NEW."motorcycle_id";
  IF bike_owner IS NULL THEN
    RAISE EXCEPTION 'Component motorcycle does not exist' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'motorcycle_components' THEN
    IF TG_OP = 'UPDATE' AND current_setting('rahal.component_cleanup', true) = 'on' THEN
      SELECT "owner_id" INTO ownership_owner FROM "motorcycle_ownerships"
        WHERE "id" = NEW."ownership_epoch" AND "motorcycle_id" = NEW."motorcycle_id";
      IF NEW."owner_id" IS NULL OR ownership_owner IS NULL OR ownership_owner <> NEW."owner_id" THEN
        RAISE EXCEPTION 'Transfer cleanup component scope does not match its ownership epoch' USING ERRCODE = '23514';
      END IF;
    ELSE
      IF bike_owner <> NEW."owner_id" THEN
        RAISE EXCEPTION 'Component owner and motorcycle scope mismatch' USING ERRCODE = '23514';
      END IF;
      SELECT "owner_id" INTO ownership_owner FROM "motorcycle_ownerships"
        WHERE "id" = NEW."ownership_epoch" AND "motorcycle_id" = NEW."motorcycle_id" AND "status" = 'CURRENT';
      IF ownership_owner IS NULL OR ownership_owner <> NEW."owner_id" THEN
        RAISE EXCEPTION 'Component ownership epoch is not current' USING ERRCODE = '23514';
      END IF;
    END IF;
    IF bike_configuration IS DISTINCT FROM NEW."configuration_id" THEN
      RAISE EXCEPTION 'Component configuration must match exact motorcycle configuration' USING ERRCODE = '23514';
    END IF;
    IF NEW."component_profile_id" IS NOT NULL THEN
      SELECT "version_number" INTO profile_version FROM "component_profiles"
        WHERE "id" = NEW."component_profile_id" AND "component_type_id" = NEW."component_type_id";
      IF profile_version IS NULL OR profile_version <> NEW."profile_version_snapshot" THEN
        RAISE EXCEPTION 'Component profile version snapshot mismatch' USING ERRCODE = '23514';
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM "configuration_component_profiles" cp
        WHERE cp."configuration_id" = NEW."configuration_id"
          AND cp."component_type_id" = NEW."component_type_id"
          AND cp."component_profile_id" = NEW."component_profile_id"
          AND cp."slot_key" = NEW."slot_key"
      ) THEN
        RAISE EXCEPTION 'Component profile is not assigned to exact configuration and slot' USING ERRCODE = '23514';
      END IF;
    END IF;
    IF NOT "rahal_component_overrides_valid"(NEW."component_profile_id", NEW."parameter_override", NEW."parameter_override_reason") THEN
      RAISE EXCEPTION 'Component override violates profile policy' USING ERRCODE = '23514';
    END IF;
    IF NEW."maintenance_record_id" IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM "maintenance_records" mr
      WHERE mr."id" = NEW."maintenance_record_id" AND mr."motorcycle_id" = NEW."motorcycle_id"
    ) THEN
      RAISE EXCEPTION 'Component maintenance record belongs to another motorcycle' USING ERRCODE = '23514';
    END IF;
    IF TG_OP = 'INSERT' THEN
      IF NEW."state" <> 'STAGED' OR NEW."revision" <> 1 THEN
        RAISE EXCEPTION 'Component instances must begin STAGED at revision 1' USING ERRCODE = '23514';
      END IF;
    ELSIF current_setting('rahal.component_cleanup', true) IS DISTINCT FROM 'on' THEN
      setting_transition := current_setting('rahal.component_transition_id', true);
      IF setting_transition IS NULL OR NOT EXISTS (
        SELECT 1 FROM "component_transitions" t
        WHERE t."id" = setting_transition
          AND t."component_instance_id" = OLD."id"
          AND t."motorcycle_id" = OLD."motorcycle_id"
          AND t."before_revision" = OLD."revision"
          AND t."after_revision" = NEW."revision"
          AND t."before_values" = "rahal_component_instance_snapshot"(OLD)
          AND t."after_values" = "rahal_component_instance_snapshot"(NEW)
      ) THEN
        RAISE EXCEPTION 'Component update requires a matching lifecycle transition' USING ERRCODE = '23514';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'component_transitions' THEN
    IF NEW."owner_id" IS NULL OR bike_owner <> NEW."owner_id" THEN
      RAISE EXCEPTION 'Component transition owner and motorcycle scope mismatch' USING ERRCODE = '23514';
    END IF;
    SELECT "owner_id" INTO ownership_owner FROM "motorcycle_ownerships"
      WHERE "id" = NEW."ownership_epoch" AND "motorcycle_id" = NEW."motorcycle_id" AND "status" = 'CURRENT';
    IF ownership_owner IS NULL OR ownership_owner <> NEW."owner_id" THEN
      RAISE EXCEPTION 'Component transition ownership epoch is not current' USING ERRCODE = '23514';
    END IF;
    SELECT * INTO existing_instance FROM "motorcycle_components" WHERE "id" = NEW."component_instance_id";
    IF NEW."sequence_number" <> coalesce((
      SELECT max("sequence_number") + 1 FROM "component_transitions"
      WHERE "component_instance_id" = NEW."component_instance_id"
    ), 1) THEN
      RAISE EXCEPTION 'Component transition sequence must be contiguous' USING ERRCODE = '23514';
    END IF;
    IF NEW."operation" = 'CREATE' THEN
      IF NEW."sequence_number" <> 1 OR NEW."before_revision" <> 0 OR NEW."after_revision" <> 1
         OR NEW."before_values" <> '{}'::jsonb
         OR NEW."after_values" <> "rahal_component_instance_snapshot"(existing_instance)
         OR NEW."after_values"->>'state' <> 'STAGED' THEN
        RAISE EXCEPTION 'CREATE transition must snapshot a new STAGED component' USING ERRCODE = '23514';
      END IF;
    ELSIF NEW."before_revision" <> existing_instance."revision"
       OR NEW."after_revision" <> existing_instance."revision" + 1
       OR NEW."before_values" <> "rahal_component_instance_snapshot"(existing_instance) THEN
      RAISE EXCEPTION 'Transition before snapshot or revision does not match component' USING ERRCODE = '23514';
    END IF;
    IF NEW."operation" = 'ACTIVATE' AND
       (NEW."before_values"->>'state' <> 'STAGED' OR NEW."after_values"->>'state' <> 'CURRENT'
        OR (NEW."after_values"->>'installedAt')::timestamptz IS DISTINCT FROM NEW."effective_at"
        OR (NEW."effective_mileage" IS NOT NULL AND (NEW."after_values"->>'installedMileage')::numeric IS DISTINCT FROM NEW."effective_mileage")) THEN
      RAISE EXCEPTION 'ACTIVATE transition must stage a current component at its effective date' USING ERRCODE = '23514';
    END IF;
    IF NEW."operation" IN ('REMOVE', 'REPLACE') AND
       (NEW."before_values"->>'state' <> 'CURRENT' OR NEW."after_values"->>'state' <> 'REMOVED'
        OR (NEW."after_values"->>'removedAt')::timestamptz IS DISTINCT FROM NEW."effective_at"
        OR coalesce(NEW."after_values"->'removedMileage', 'null'::jsonb) IS DISTINCT FROM coalesce(to_jsonb(NEW."effective_mileage"), 'null'::jsonb)) THEN
      RAISE EXCEPTION 'REMOVE/REPLACE transition must remove a current component at its effective date' USING ERRCODE = '23514';
    END IF;
    IF NEW."operation" = 'REPLACE' AND NOT EXISTS (
      SELECT 1 FROM "motorcycle_components" c
      WHERE c."id" = NEW."related_component_id" AND c."motorcycle_id" = NEW."motorcycle_id"
    ) THEN
      RAISE EXCEPTION 'Replacement component must exist on the same motorcycle' USING ERRCODE = '23514';
    END IF;
    IF jsonb_typeof(NEW."evidence_ids") <> 'array' OR EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(NEW."evidence_ids") ev(id)
      WHERE NOT EXISTS (
        SELECT 1 FROM "motorcycle_evidence" e
        WHERE e."id" = ev.id AND e."motorcycle_id" = NEW."motorcycle_id" AND e."owner_id" = NEW."owner_id"
      )
    ) THEN
      RAISE EXCEPTION 'Transition evidence belongs to another owner or motorcycle' USING ERRCODE = '23514';
    END IF;
  ELSIF TG_TABLE_NAME = 'component_evidence_links' THEN
    IF bike_owner <> NEW."owner_id" THEN
      RAISE EXCEPTION 'Component evidence link owner and motorcycle scope mismatch' USING ERRCODE = '23514';
    END IF;
    SELECT "owner_id" INTO ownership_owner FROM "motorcycle_ownerships"
      WHERE "id" = NEW."ownership_epoch" AND "motorcycle_id" = NEW."motorcycle_id" AND "status" = 'CURRENT';
    IF ownership_owner IS NULL OR ownership_owner <> NEW."owner_id" THEN
      RAISE EXCEPTION 'Component evidence ownership epoch is not current' USING ERRCODE = '23514';
    END IF;
    SELECT "motorcycle_id", "owner_id" INTO evidence_motorcycle, evidence_owner
      FROM "motorcycle_evidence" WHERE "id" = NEW."evidence_id";
    IF evidence_motorcycle IS DISTINCT FROM NEW."motorcycle_id" OR evidence_owner IS DISTINCT FROM NEW."owner_id" THEN
      RAISE EXCEPTION 'Component evidence scope mismatch' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION "rahal_component_transition_authorizes_update"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('rahal.component_transition_id', NEW."id", true);
  RETURN NEW;
END;
$$;
CREATE TRIGGER "motorcycle_components_scope"
  BEFORE INSERT OR UPDATE ON "motorcycle_components" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_component_scope"();
CREATE TRIGGER "component_transitions_scope"
  BEFORE INSERT ON "component_transitions" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_component_scope"();
CREATE TRIGGER "component_transitions_authorize_instance_update"
  AFTER INSERT ON "component_transitions" FOR EACH ROW EXECUTE FUNCTION "rahal_component_transition_authorizes_update"();
CREATE TRIGGER "component_evidence_links_scope"
  BEFORE INSERT ON "component_evidence_links" FOR EACH ROW EXECUTE FUNCTION "rahal_validate_component_scope"();

CREATE OR REPLACE FUNCTION "rahal_require_component_create_transition"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "component_transitions" t
    WHERE t."component_instance_id" = NEW."id"
      AND t."motorcycle_id" = NEW."motorcycle_id"
      AND t."operation" = 'CREATE'
      AND t."sequence_number" = 1
      AND t."before_revision" = 0
      AND t."after_revision" = 1
  ) THEN
    RAISE EXCEPTION 'Every component instance requires an initial CREATE transition' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER "motorcycle_components_create_transition_required"
  AFTER INSERT ON "motorcycle_components" DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "rahal_require_component_create_transition"();

CREATE OR REPLACE FUNCTION "rahal_reject_component_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'component_transitions' THEN
    IF TG_OP = 'UPDATE'
       AND current_setting('rahal.component_cleanup', true) = 'on'
       AND NEW."owner_id" IS NULL AND NEW."actor_id" IS NULL AND NEW."ownership_epoch" IS NULL
       AND NEW."operation_id" IS NULL AND NEW."operation_hash" IS NULL
       AND NEW."evidence_ids" = '[]'::jsonb AND NEW."details" = '{}'::jsonb
       AND NEW."before_values" = OLD."before_values" - 'ownerId' - 'ownershipEpoch'
       AND NEW."after_values" = OLD."after_values" - 'ownerId' - 'ownershipEpoch'
       AND (to_jsonb(NEW) - ARRAY['owner_id', 'actor_id', 'ownership_epoch', 'operation_id', 'operation_hash', 'evidence_ids', 'details', 'before_values', 'after_values'])
           = (to_jsonb(OLD) - ARRAY['owner_id', 'actor_id', 'ownership_epoch', 'operation_id', 'operation_hash', 'evidence_ids', 'details', 'before_values', 'after_values']) THEN
      RETURN NEW;
    END IF;
    IF TG_OP = 'DELETE' AND current_setting('rahal.component_cleanup', true) = 'on' THEN
      RETURN OLD;
    END IF;
  ELSIF TG_TABLE_NAME = 'motorcycle_components' THEN
    IF TG_OP = 'UPDATE'
       AND current_setting('rahal.component_transition_id', true) IS NOT NULL
       AND EXISTS (
         SELECT 1 FROM "component_transitions" t
         WHERE t."id" = current_setting('rahal.component_transition_id', true)
           AND t."component_instance_id" = OLD."id"
           AND t."before_values" = "rahal_component_instance_snapshot"(OLD)
           AND t."after_values" = "rahal_component_instance_snapshot"(NEW)
       ) THEN
      RETURN NEW;
    END IF;
    IF TG_OP = 'DELETE' AND current_setting('rahal.component_cleanup', true) = 'on' THEN
      RETURN OLD;
    END IF;
    IF TG_OP = 'UPDATE'
       AND current_setting('rahal.component_cleanup', true) = 'on'
       AND NEW."owner_id" IS NOT NULL AND NEW."ownership_epoch" IS NOT NULL
       AND (to_jsonb(NEW) - ARRAY['owner_id', 'ownership_epoch'])
           = (to_jsonb(OLD) - ARRAY['owner_id', 'ownership_epoch']) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'Immutable component record: % on %', TG_OP, TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$;
CREATE TRIGGER "component_profiles_immutable"
  BEFORE UPDATE OR DELETE ON "component_profiles" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_component_mutation"();
CREATE TRIGGER "motorcycle_components_immutable"
  BEFORE UPDATE OR DELETE ON "motorcycle_components" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_component_mutation"();
CREATE TRIGGER "component_transitions_append_only"
  BEFORE UPDATE OR DELETE ON "component_transitions" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_component_mutation"();
CREATE TRIGGER "component_evidence_links_no_update"
  BEFORE UPDATE ON "component_evidence_links" FOR EACH ROW EXECUTE FUNCTION "rahal_reject_component_mutation"();