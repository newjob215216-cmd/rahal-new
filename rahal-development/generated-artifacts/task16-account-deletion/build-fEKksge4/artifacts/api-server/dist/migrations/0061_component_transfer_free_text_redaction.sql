-- Forward-only privacy tightening: unrestricted string profile inputs can
-- contain owner-private free text. Retain bounded mechanical inputs, but
-- redact owner-entered string overrides from rows and transition snapshots.
CREATE FUNCTION "rahal_transferable_component_overrides"(profile_id text, overrides jsonb) RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT coalesce(jsonb_object_agg(entry.key, entry.value), '{}'::jsonb)
  FROM jsonb_each(overrides) entry
  JOIN "component_profiles" profile ON profile.id = profile_id
  JOIN LATERAL jsonb_array_elements(profile.profile_data->'parameters') parameter(value)
    ON parameter.value->>'key' = entry.key
  WHERE parameter.value->'input'->>'type' IN ('number', 'integer', 'boolean', 'enum')
$$;

CREATE FUNCTION "rahal_redact_component_snapshot_overrides"(snapshot jsonb) RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN jsonb_typeof(snapshot) = 'object' AND snapshot ? 'parameterOverride'
    THEN jsonb_set(snapshot, '{parameterOverride}',
      "rahal_transferable_component_overrides"(
        snapshot->>'componentProfileId', snapshot->'parameterOverride'))
    ELSE snapshot END
$$;

-- All permitted cleanup changes must be the exact deterministic scrub.
-- Ordinary lifecycle updates still require their matching transition.
CREATE OR REPLACE FUNCTION "rahal_reject_component_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'component_transitions' THEN
    IF TG_OP = 'UPDATE'
       AND current_setting('rahal.component_cleanup', true) = 'on'
       AND NEW."owner_id" IS NULL AND NEW."actor_id" IS NULL AND NEW."ownership_epoch" IS NULL
       AND NEW."operation_id" IS NULL AND NEW."operation_hash" IS NULL
       AND NEW."evidence_ids" = '[]'::jsonb AND NEW."details" = '{}'::jsonb
       AND NEW."before_values" = "rahal_redact_component_snapshot_overrides"(
         OLD."before_values" - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch'
         - 'source' - 'serialNumber' - 'serial_number'
         - 'parameterOverrideReason' - 'parameter_override_reason'
         - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason')
       AND NEW."after_values" = "rahal_redact_component_snapshot_overrides"(
         OLD."after_values" - 'ownerId' - 'owner_id' - 'ownershipEpoch' - 'ownership_epoch'
         - 'source' - 'serialNumber' - 'serial_number'
         - 'parameterOverrideReason' - 'parameter_override_reason'
         - 'assignmentParameterOverrideReason' - 'assignment_parameter_override_reason')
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
       AND NEW."parameter_override" = "rahal_transferable_component_overrides"(
         OLD."component_profile_id", OLD."parameter_override")
       AND ((OLD."parameter_override_reason" IS NULL AND NEW."parameter_override_reason" IS NULL)
         OR (OLD."parameter_override_reason" IS NOT NULL AND NEW."parameter_override_reason" = 'WITHHELD_ON_OWNERSHIP_TRANSFER'))
       AND ((OLD."assignment_parameter_override_reason" IS NULL AND NEW."assignment_parameter_override_reason" IS NULL)
         OR (OLD."assignment_parameter_override_reason" IS NOT NULL AND NEW."assignment_parameter_override_reason" = 'WITHHELD_ON_OWNERSHIP_TRANSFER'))
       AND (to_jsonb(NEW) - ARRAY['owner_id', 'ownership_epoch', 'source', 'serial_number',
         'parameter_override', 'parameter_override_reason', 'assignment_parameter_override_reason'])
           = (to_jsonb(OLD) - ARRAY['owner_id', 'ownership_epoch', 'source', 'serial_number',
         'parameter_override', 'parameter_override_reason', 'assignment_parameter_override_reason']) THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'Immutable component record: % on %', TG_OP, TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$;