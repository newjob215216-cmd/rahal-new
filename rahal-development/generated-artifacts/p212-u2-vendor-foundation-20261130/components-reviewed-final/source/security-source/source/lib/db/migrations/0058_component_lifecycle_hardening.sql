-- 0057 may already have been applied with the original OEM default and without
-- transfer/privacy cleanup. Keep this migration safe for both corrected fresh
-- installs and databases that ran that earlier draft.
ALTER TABLE "motorcycle_components"
  ALTER COLUMN "is_oem" DROP NOT NULL,
  ALTER COLUMN "is_oem" DROP DEFAULT;
COMMENT ON COLUMN "motorcycle_components"."is_oem" IS
  'true=OEM, false=aftermarket, NULL=unknown/not recorded';

ALTER TABLE "component_transitions"
  ALTER COLUMN "operation_id" DROP NOT NULL,
  ALTER COLUMN "operation_hash" DROP NOT NULL,
  DROP CONSTRAINT IF EXISTS "component_transitions_operation_identity_check",
  ADD CONSTRAINT "component_transitions_operation_identity_check"
    CHECK (("operation_id" IS NULL AND "operation_hash" IS NULL)
      OR (length(trim("operation_id")) > 0 AND "operation_hash" ~ '^[A-Fa-f0-9]{64}$'));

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

CREATE OR REPLACE FUNCTION "rahal_validate_configuration_component_profile"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE stored_profile_data jsonb;
BEGIN
  SELECT cp."profile_data" INTO stored_profile_data
    FROM "component_profiles" cp
    WHERE cp."id" = NEW."component_profile_id"
      AND cp."component_type_id" = NEW."component_type_id";
  IF stored_profile_data IS NULL
     OR NOT "rahal_component_overrides_valid"(
       NEW."component_profile_id", NEW."parameter_override", NEW."parameter_override_reason"
     ) THEN
    RAISE EXCEPTION 'Invalid or unbounded component profile override' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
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
    IF NOT "rahal_component_overrides_valid"(
      NEW."component_profile_id", NEW."parameter_override", NEW."parameter_override_reason"
    ) THEN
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