-- Forward-only D02 correction. No row/history rewrite and no schema redesign.
-- Current assignments admit NEW instances/activations, not retirement of already
-- admitted immutable profile pins. Keep every other scope/transition check from
-- 0058, and leave the 0060/0061 override/immutability/privacy triggers untouched.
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
  requires_current_assignment boolean;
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
    requires_current_assignment := true;
    IF TG_OP = 'UPDATE' THEN
      -- Null-safe comparison of the entire saved assignment/pin identity.
      -- STAGED -> CURRENT is still a new installation, even with unchanged pins.
      requires_current_assignment :=
        ROW(NEW."motorcycle_id", NEW."configuration_id", NEW."component_type_id",
            NEW."component_profile_id", NEW."profile_version_snapshot", NEW."slot_key")
        IS DISTINCT FROM
        ROW(OLD."motorcycle_id", OLD."configuration_id", OLD."component_type_id",
            OLD."component_profile_id", OLD."profile_version_snapshot", OLD."slot_key")
        OR (OLD."state" = 'STAGED' AND NEW."state" = 'CURRENT');
    END IF;
    IF NEW."component_profile_id" IS NOT NULL THEN
      SELECT "version_number" INTO profile_version FROM "component_profiles"
        WHERE "id" = NEW."component_profile_id" AND "component_type_id" = NEW."component_type_id";
      IF profile_version IS NULL OR profile_version <> NEW."profile_version_snapshot" THEN
        RAISE EXCEPTION 'Component profile version snapshot mismatch' USING ERRCODE = '23514';
      END IF;
      IF requires_current_assignment AND NOT EXISTS (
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