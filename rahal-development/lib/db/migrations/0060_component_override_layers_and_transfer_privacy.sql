-- Forward-only: preserve distinct assignment and instance override origins.
-- Existing effective overrides cannot be split safely; leave them in the
-- instance layer and record an empty assignment snapshot for older rows.
ALTER TABLE "motorcycle_components"
  ADD COLUMN "assignment_parameter_override" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN "assignment_parameter_override_reason" text;
ALTER TABLE "motorcycle_components"
  ADD CONSTRAINT "motorcycle_components_assignment_override_check"
  CHECK (jsonb_typeof("assignment_parameter_override") = 'object'
    AND pg_column_size("assignment_parameter_override") <= 16384);

-- maxOverrides is a cap on entries contributed across both layers, not a
-- boolean "may override". Counting before merging prevents key collisions
-- from concealing an override and enforces a separate reason for each layer.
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
    IF parameter IS NULL OR parameter->'overridePolicy'->>'allowed' <> 'true' THEN RETURN false; END IF;
    override_max := (parameter->'overridePolicy'->>'maxOverrides')::integer;
    IF override_count > override_max THEN RETURN false; END IF;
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
    IF parameter->'overridePolicy'->>'reasonRequired' = 'true' AND length(trim(coalesce(override_reason, ''))) = 0 THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END;
$$;

CREATE FUNCTION "rahal_component_layered_overrides_valid"(
  profile_id text, assignment jsonb, assignment_reason text, instance jsonb, instance_reason text
) RETURNS boolean LANGUAGE plpgsql STABLE AS $$
DECLARE total_entries integer; limit_value integer; key_name text; policy jsonb;
BEGIN
  IF NOT "rahal_component_overrides_valid"(profile_id, assignment, assignment_reason)
     OR NOT "rahal_component_overrides_valid"(profile_id, instance, instance_reason) THEN RETURN false; END IF;
  total_entries := (SELECT count(*) FROM jsonb_object_keys(assignment))
                 + (SELECT count(*) FROM jsonb_object_keys(instance));
  IF total_entries > 32 THEN RETURN false; END IF;
  FOR key_name IN SELECT key FROM jsonb_object_keys(assignment || instance) AS keys(key) LOOP
    SELECT p.value->'overridePolicy' INTO policy
    FROM "component_profiles" cp, jsonb_array_elements(cp."profile_data"->'parameters') AS p(value)
    WHERE cp."id" = profile_id AND p.value->>'key' = key_name;
    IF policy IS NULL OR total_entries > (policy->>'maxOverrides')::integer THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END;
$$;

-- New writes must snapshot the exact assignment selected at creation time.
CREATE FUNCTION "rahal_validate_component_override_layers"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE assignment_record record;
BEGIN
  IF NEW."component_profile_id" IS NULL THEN
    IF NEW."assignment_parameter_override" <> '{}'::jsonb
       OR NEW."assignment_parameter_override_reason" IS NOT NULL THEN
      RAISE EXCEPTION 'Unprofiled component cannot have an assignment override' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  SELECT cp."parameter_override", cp."parameter_override_reason" INTO assignment_record
  FROM "configuration_component_profiles" cp
  WHERE cp."configuration_id" = NEW."configuration_id"
    AND cp."component_type_id" = NEW."component_type_id"
    AND cp."component_profile_id" = NEW."component_profile_id"
    AND cp."slot_key" = NEW."slot_key";
  IF NOT FOUND OR NEW."assignment_parameter_override" IS DISTINCT FROM assignment_record."parameter_override"
     OR NEW."assignment_parameter_override_reason" IS DISTINCT FROM assignment_record."parameter_override_reason"
     OR NOT "rahal_component_layered_overrides_valid"(
       NEW."component_profile_id", NEW."assignment_parameter_override", NEW."assignment_parameter_override_reason",
       NEW."parameter_override", NEW."parameter_override_reason"
     ) THEN
    RAISE EXCEPTION 'Component override layers violate exact assignment or profile policy' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "motorcycle_components_override_layers_validate"
  BEFORE INSERT ON "motorcycle_components"
  FOR EACH ROW EXECUTE FUNCTION "rahal_validate_component_override_layers"();

CREATE OR REPLACE FUNCTION "rahal_component_instance_snapshot"(instance "motorcycle_components") RETURNS jsonb
LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_object(
    'ownerId', ($1)."owner_id", 'ownershipEpoch', ($1)."ownership_epoch",
    'configurationId', ($1)."configuration_id", 'componentTypeId', ($1)."component_type_id",
    'componentProfileId', ($1)."component_profile_id", 'profileVersionSnapshot', ($1)."profile_version_snapshot",
    'slotKey', ($1)."slot_key", 'state', ($1)."state", 'fitmentStatus', ($1)."fitment_status",
    'provenance', ($1)."provenance", 'source', ($1)."source", 'isOem', ($1)."is_oem",
    'brand', ($1)."brand", 'partNumber', ($1)."part_number",
    'maintenanceRecordId', ($1)."maintenance_record_id",
    'parameterOverride', ($1)."parameter_override", 'parameterOverrideReason', ($1)."parameter_override_reason",
    'assignmentParameterOverride', ($1)."assignment_parameter_override",
    'assignmentParameterOverrideReason', ($1)."assignment_parameter_override_reason",
    'serialNumber', ($1)."serial_number", 'installedAt', ($1)."installed_at",
    'installedMileage', ($1)."installed_mileage", 'removedAt', ($1)."removed_at",
    'removedMileage', ($1)."removed_mileage", 'revision', ($1)."revision"
  )
$$;

-- Cleanup can ONLY scrub selected owner-private data during transfer, never
-- rewrite mechanical facts. Normal lifecycle changes still require a matching
-- append-only transition; purge remains under the existing cleanup gate.
CREATE OR REPLACE FUNCTION "rahal_reject_component_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'component_transitions' THEN
    IF TG_OP = 'UPDATE'
       AND current_setting('rahal.component_cleanup', true) = 'on'
       AND NEW."owner_id" IS NULL AND NEW."actor_id" IS NULL AND NEW."ownership_epoch" IS NULL
       AND NEW."operation_id" IS NULL AND NEW."operation_hash" IS NULL
       AND NEW."evidence_ids" = '[]'::jsonb AND NEW."details" = '{}'::jsonb
       AND NEW."before_values" = OLD."before_values"
         - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch'
         - 'source' - 'serialNumber' - 'serial_number'
         - 'parameterOverrideReason' - 'parameter_override_reason'
         - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason'
       AND NEW."after_values" = OLD."after_values"
         - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch'
         - 'source' - 'serialNumber' - 'serial_number'
         - 'parameterOverrideReason' - 'parameter_override_reason'
         - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason'
       AND (to_jsonb(NEW) - ARRAY['owner_id', 'actor_id', 'ownership_epoch', 'operation_id', 'operation_hash', 'evidence_ids', 'details', 'before_values', 'after_values'])
           = (to_jsonb(OLD) - ARRAY['owner_id', 'actor_id', 'ownership_epoch', 'operation_id', 'operation_hash', 'evidence_ids', 'details', 'before_values', 'after_values']) THEN
      RETURN NEW;
    END IF;
    IF TG_OP = 'DELETE' AND current_setting('rahal.component_cleanup', true) = 'on' THEN RETURN OLD; END IF;
  ELSIF TG_TABLE_NAME = 'motorcycle_components' THEN
    IF TG_OP = 'UPDATE'
       AND current_setting('rahal.component_transition_id', true) IS NOT NULL
       AND EXISTS (
         SELECT 1 FROM "component_transitions" t
         WHERE t."id" = current_setting('rahal.component_transition_id', true)
           AND t."component_instance_id" = OLD."id"
           AND t."before_values" = "rahal_component_instance_snapshot"(OLD)
           AND t."after_values" = "rahal_component_instance_snapshot"(NEW)
       ) THEN RETURN NEW; END IF;
    IF TG_OP = 'DELETE' AND current_setting('rahal.component_cleanup', true) = 'on' THEN RETURN OLD; END IF;
    IF TG_OP = 'UPDATE' AND current_setting('rahal.component_cleanup', true) = 'on'
       AND NEW."owner_id" IS NOT NULL AND NEW."ownership_epoch" IS NOT NULL
       AND NEW."source" = 'WITHHELD_ON_OWNERSHIP_TRANSFER'
       AND NEW."serial_number" IS NULL
       AND ((OLD."parameter_override_reason" IS NULL AND NEW."parameter_override_reason" IS NULL)
         OR (OLD."parameter_override_reason" IS NOT NULL AND NEW."parameter_override_reason" = 'WITHHELD_ON_OWNERSHIP_TRANSFER'))
       AND ((OLD."assignment_parameter_override_reason" IS NULL AND NEW."assignment_parameter_override_reason" IS NULL)
         OR (OLD."assignment_parameter_override_reason" IS NOT NULL AND NEW."assignment_parameter_override_reason" = 'WITHHELD_ON_OWNERSHIP_TRANSFER'))
       AND (to_jsonb(NEW) - ARRAY['owner_id', 'ownership_epoch', 'source', 'serial_number',
         'parameter_override_reason', 'assignment_parameter_override_reason'])
           = (to_jsonb(OLD) - ARRAY['owner_id', 'ownership_epoch', 'source', 'serial_number',
         'parameter_override_reason', 'assignment_parameter_override_reason']) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'Immutable component record: % on %', TG_OP, TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$;