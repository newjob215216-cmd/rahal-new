-- The 0057 override validator originally used a PL/pgSQL variable with the
-- same name as the selected profile_data column. Qualify the stored column
-- and use a distinct variable name so assignment trigger execution is stable.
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