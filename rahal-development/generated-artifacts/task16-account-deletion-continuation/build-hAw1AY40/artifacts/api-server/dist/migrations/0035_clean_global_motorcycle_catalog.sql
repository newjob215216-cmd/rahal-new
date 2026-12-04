-- Destructive, explicitly approved replacement of the development motorcycle
-- catalog with a deterministic rider-facing global catalog.
--
-- Existing motorcycles are retained as legacy identities before their catalog
-- configurations are removed. Catalog-owned profiles, aggregates, metadata,
-- sources, and import checkpoints are intentionally discarded.

SELECT pg_advisory_xact_lock(hashtext('rahal-clean-global-motorcycle-catalog'));

UPDATE "motorcycles"
SET
  "configuration_id" = NULL,
  "identity_type" = 'LEGACY_FREEFORM',
  "updated_at" = now(),
  "revision" = "revision" + 1
WHERE "configuration_id" IS NOT NULL;

DELETE FROM "catalog_import_runs";
DELETE FROM "motorcycle_configurations";
DELETE FROM "catalog_sources";

INSERT INTO "catalog_sources" (
  "id", "name", "url", "retrieved_at", "limitations", "provider",
  "source_version", "content_checksum", "license_status", "status"
) VALUES (
  'catalog-source-rahal-global-2026',
  'RAHAL clean global motorcycle catalog',
  'https://rahal.app/catalog/global/2026',
  now(),
  'Internally curated canonical identities for rider selection. Not manufacturer-verified, exhaustive, or a substitute for regional homologation data.',
  'RAHAL',
  'global-2026.1',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'UNKNOWN',
  'IMPORTED'
);

CREATE TEMP TABLE "_rahal_global_models" (
  "slug" text PRIMARY KEY,
  "manufacturer" text NOT NULL,
  "model" text NOT NULL,
  "engine_size" text NOT NULL,
  "variant" text NOT NULL,
  "market" text NOT NULL,
  "language" text NOT NULL,
  "start_year" integer NOT NULL,
  "end_year" integer NOT NULL
) ON COMMIT DROP;

INSERT INTO "_rahal_global_models" VALUES
  ('cfmoto-250cl-x', 'CFMOTO', '250CL-X', '249cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('cfmoto-450mt', 'CFMOTO', '450MT', '449cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('honda-gold-wing-tour', 'Honda', 'Gold Wing', '1833cc', 'Tour', 'GLOBAL', 'en', 2018, 2026),
  ('honda-africa-twin', 'Honda', 'Africa Twin', '1084cc', 'Standard', 'GLOBAL', 'en', 2020, 2026),
  ('honda-cb650r', 'Honda', 'CB650R', '649cc', 'Standard', 'GLOBAL', 'en', 2019, 2026),
  ('yamaha-mt-07', 'Yamaha', 'MT-07', '689cc', 'Standard', 'GLOBAL', 'en', 2018, 2026),
  ('yamaha-yzf-r1', 'Yamaha', 'YZF-R1', '998cc', 'Standard', 'GLOBAL', 'en', 2015, 2026),
  ('kawasaki-ninja-400', 'Kawasaki', 'Ninja 400', '399cc', 'Standard', 'GLOBAL', 'en', 2018, 2023),
  ('kawasaki-ninja-500', 'Kawasaki', 'Ninja 500', '451cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('bmw-r-1250-gs', 'BMW', 'R 1250 GS', '1254cc', 'Standard', 'GLOBAL', 'en', 2019, 2023),
  ('bmw-r-1300-gs', 'BMW', 'R 1300 GS', '1300cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('suzuki-gsx-8r', 'Suzuki', 'GSX-8R', '776cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('suzuki-v-strom-800de', 'Suzuki', 'V-Strom 800DE', '776cc', 'Standard', 'GLOBAL', 'en', 2023, 2026),
  ('ktm-390-duke', 'KTM', '390 Duke', '399cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('ktm-890-adventure', 'KTM', '890 Adventure', '889cc', 'Standard', 'GLOBAL', 'en', 2021, 2026),
  ('ducati-panigale-v2', 'Ducati', 'Panigale V2', '955cc', 'Standard', 'GLOBAL', 'en', 2020, 2024),
  ('ducati-monster', 'Ducati', 'Monster', '937cc', 'Standard', 'GLOBAL', 'en', 2021, 2026),
  ('harley-sportster-s', 'Harley-Davidson', 'Sportster S', '1252cc', 'Standard', 'GLOBAL', 'en', 2021, 2026),
  ('harley-pan-america-1250', 'Harley-Davidson', 'Pan America 1250', '1252cc', 'Standard', 'GLOBAL', 'en', 2021, 2026),
  ('triumph-street-triple-765', 'Triumph', 'Street Triple 765', '765cc', 'Standard', 'GLOBAL', 'en', 2023, 2026),
  ('triumph-scrambler-900', 'Triumph', 'Scrambler 900', '900cc', 'Standard', 'GLOBAL', 'en', 2023, 2026),
  ('vespa-gts-300', 'Vespa', 'GTS 300', '278cc', 'Standard', 'GLOBAL', 'en', 2023, 2026),
  ('vespa-primavera-150', 'Vespa', 'Primavera 150', '155cc', 'Standard', 'GLOBAL', 'en', 2021, 2026),
  ('royal-enfield-himalayan-450', 'Royal Enfield', 'Himalayan 450', '452cc', 'Standard', 'GLOBAL', 'en', 2024, 2026),
  ('royal-enfield-classic-350', 'Royal Enfield', 'Classic 350', '349cc', 'Standard', 'GLOBAL', 'en', 2021, 2026);

INSERT INTO "motorcycle_configurations" (
  "id", "manufacturer", "model", "model_year", "engine_size", "variant",
  "market", "language", "normalized_key", "supported"
)
SELECT
  'global-' || model."slug" || '-' || year_value,
  model."manufacturer",
  model."model",
  year_value,
  model."engine_size",
  model."variant",
  model."market",
  model."language",
  lower(model."manufacturer") || '|' || lower(model."model") || '|' ||
    year_value::text || '|' || lower(model."engine_size") || '|' ||
    lower(model."variant") || '|' || lower(model."market") || '|' ||
    lower(model."language"),
  true
FROM "_rahal_global_models" model
CROSS JOIN LATERAL generate_series(model."start_year", model."end_year") year_value;

INSERT INTO "motorcycle_configuration_sources" ("configuration_id", "source_id")
SELECT "id", 'catalog-source-rahal-global-2026'
FROM "motorcycle_configurations";

INSERT INTO "motorcycle_configuration_specs" (
  "configuration_id", "specs", "verification_status", "source_id"
)
SELECT "id", '{}'::jsonb, 'UNAVAILABLE', 'catalog-source-rahal-global-2026'
FROM "motorcycle_configurations";

INSERT INTO "motorcycle_configuration_images" (
  "configuration_id", "image_url", "license_status", "source_url", "source_id"
)
SELECT "id", NULL, 'UNAVAILABLE', NULL, 'catalog-source-rahal-global-2026'
FROM "motorcycle_configurations";

DO $$
DECLARE
  configuration_count integer;
  manufacturer_count integer;
  duplicate_count integer;
  metadata_mismatch integer;
BEGIN
  SELECT count(*), count(DISTINCT "manufacturer")
  INTO configuration_count, manufacturer_count
  FROM "motorcycle_configurations"
  WHERE "supported" = true;

  SELECT count(*) INTO duplicate_count
  FROM (
    SELECT "normalized_key"
    FROM "motorcycle_configurations"
    GROUP BY "normalized_key"
    HAVING count(*) > 1
  ) duplicates;

  SELECT count(*) INTO metadata_mismatch
  FROM "motorcycle_configurations" configuration
  LEFT JOIN "motorcycle_configuration_sources" source_link
    ON source_link."configuration_id" = configuration."id"
  LEFT JOIN "motorcycle_configuration_specs" specs
    ON specs."configuration_id" = configuration."id"
  LEFT JOIN "motorcycle_configuration_images" images
    ON images."configuration_id" = configuration."id"
  WHERE source_link."configuration_id" IS NULL
     OR specs."configuration_id" IS NULL
     OR images."configuration_id" IS NULL;

  IF configuration_count <> 134 THEN
    RAISE EXCEPTION 'Expected 134 canonical configurations, found %', configuration_count;
  END IF;
  IF manufacturer_count <> 12 THEN
    RAISE EXCEPTION 'Expected 12 canonical manufacturers, found %', manufacturer_count;
  END IF;
  IF duplicate_count <> 0 THEN
    RAISE EXCEPTION 'Found % duplicate normalized catalog identities', duplicate_count;
  END IF;
  IF metadata_mismatch <> 0 THEN
    RAISE EXCEPTION 'Found % configurations without complete catalog metadata', metadata_mismatch;
  END IF;
END $$;