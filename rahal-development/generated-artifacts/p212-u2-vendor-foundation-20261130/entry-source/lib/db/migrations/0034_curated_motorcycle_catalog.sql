-- Replace the rider-visible imported catalog with a small,
-- deterministic set of globally recognized motorcycle identities.
--
-- This migration is deliberately idempotent.  Curated identities have stable
-- ids and an exact seven-dimensional identity; imported identities are never
-- removed when an owner, a knowledge profile, an aggregate, or provenance
-- evidence still depends on them.

INSERT INTO "catalog_sources" (
  "id", "name", "url", "retrieved_at", "limitations", "provider",
  "source_version", "content_checksum", "license_status", "status"
) VALUES (
  'catalog-source-curated-2025',
  'RAHAL curated motorcycle catalog',
  'https://rahal.app/catalog/curated/2025',
  TIMESTAMPTZ '2025-01-01 00:00:00+00',
  'An internally curated representative catalog. It is not manufacturer-verified, exhaustive, or a regional model listing.',
  'RAHAL',
  'curated-2025.1',
  'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  'UNKNOWN',
  'IMPORTED'
) ON CONFLICT ("id") DO UPDATE SET
  "name" = EXCLUDED."name",
  "limitations" = EXCLUDED."limitations",
  "source_version" = EXCLUDED."source_version",
  "license_status" = EXCLUDED."license_status",
  "status" = EXCLUDED."status";

-- id, manufacturer, model, year, engine size, variant, market, language
CREATE TEMP TABLE "_rahal_curated_configurations" (
  "id" text PRIMARY KEY,
  "manufacturer" text NOT NULL,
  "model" text NOT NULL,
  "model_year" integer NOT NULL,
  "engine_size" text NOT NULL,
  "variant" text NOT NULL,
  "market" text NOT NULL,
  "language" text NOT NULL,
  "start_year" integer NOT NULL
) ON COMMIT DROP;

INSERT INTO "_rahal_curated_configurations" VALUES
  ('curated-honda-gold-wing-2024', 'Honda', 'Gold Wing', 2024, '1833cc', 'Tour', 'GLOBAL', 'en', 1975),
  ('curated-honda-cbr600rr-2024', 'Honda', 'CBR600RR', 2024, '599cc', 'Standard', 'GLOBAL', 'en', 2003),
  ('curated-honda-africa-twin-2024', 'Honda', 'Africa Twin', 2024, '1084cc', 'Standard', 'GLOBAL', 'en', 1988),
  ('curated-honda-cb650r-2024', 'Honda', 'CB650R', 2024, '649cc', 'Standard', 'GLOBAL', 'en', 2018),
  ('curated-yamaha-yzf-r1-2024', 'Yamaha', 'YZF-R1', 2024, '998cc', 'Standard', 'GLOBAL', 'en', 1998),
  ('curated-yamaha-mt-07-2024', 'Yamaha', 'MT-07', 2024, '689cc', 'Standard', 'GLOBAL', 'en', 2014),
  ('curated-kawasaki-ninja-400-2024', 'Kawasaki', 'Ninja 400', 2024, '399cc', 'Standard', 'GLOBAL', 'en', 2018),
  ('curated-suzuki-gsx-8r-2024', 'Suzuki', 'GSX-8R', 2024, '776cc', 'Standard', 'GLOBAL', 'en', 2023),
  ('curated-bmw-r-1250-gs-2024', 'BMW', 'R 1250 GS', 2024, '1254cc', 'Standard', 'GLOBAL', 'en', 2019),
  ('curated-bmw-r-1300-gs-2024', 'BMW', 'R 1300 GS', 2024, '1300cc', 'Standard', 'GLOBAL', 'en', 2023),
  ('curated-ducati-panigale-v2-2024', 'Ducati', 'Panigale V2', 2024, '955cc', 'Standard', 'GLOBAL', 'en', 2020),
  ('curated-ktm-390-duke-2024', 'KTM', '390 Duke', 2024, '399cc', 'Standard', 'GLOBAL', 'en', 2013),
  ('curated-cfmoto-250cl-x-2024', 'CFMOTO', '250CL-X', 2024, '249cc', 'Standard', 'GLOBAL', 'en', 2020),
  ('curated-triumph-street-triple-765-2024', 'Triumph', 'Street Triple 765', 2024, '765cc', 'Standard', 'GLOBAL', 'en', 2017),
  ('curated-aprilia-rs-660-2024', 'Aprilia', 'RS 660', 2024, '659cc', 'Standard', 'GLOBAL', 'en', 2020),
  ('curated-harley-davidson-sportster-s-2024', 'Harley-Davidson', 'Sportster S', 2024, '1252cc', 'Standard', 'GLOBAL', 'en', 2021),
  ('curated-royal-enfield-himalayan-450-2024', 'Royal Enfield', 'Himalayan 450', 2024, '452cc', 'Standard', 'GLOBAL', 'en', 2024),
  ('curated-vespa-gts-300-2024', 'Vespa', 'GTS 300', 2024, '278cc', 'Standard', 'GLOBAL', 'en', 2003),
  ('curated-indian-scout-2024', 'Indian', 'Scout', 2024, '1250cc', 'Standard', 'GLOBAL', 'en', 2015);

-- Expand each representative model across its historically plausible years
-- through the fixed catalog horizon.  2024 is already present above.
INSERT INTO "_rahal_curated_configurations"
SELECT 'curated-' || trim(both '-' from regexp_replace(lower("manufacturer" || '-' || "model"), '[^a-z0-9]+', '-', 'g')) || '-' || y,
  "manufacturer", "model", y, "engine_size", "variant", "market", "language", "start_year"
FROM (SELECT DISTINCT "manufacturer", "model", "engine_size", "variant", "market", "language", "start_year"
      FROM "_rahal_curated_configurations") base
CROSS JOIN generate_series("start_year", 2026) y
WHERE y <> 2024;

-- Resolve by normalized identity, not only by the curated id.  This keeps an
-- existing referenced id stable when an importer used the same exact key.
INSERT INTO "motorcycle_configurations" (
  "id", "manufacturer", "model", "model_year", "engine_size", "variant",
  "market", "language", "normalized_key", "supported"
)
SELECT "id", "manufacturer", "model", "model_year", "engine_size", "variant",
  "market", "language",
  lower("manufacturer") || '|' || lower("model") || '|' || "model_year"::text ||
    '|' || lower("engine_size") || '|' || lower("variant") || '|' ||
    lower("market") || '|' || lower("language"),
  true
FROM "_rahal_curated_configurations"
ON CONFLICT ("normalized_key") DO UPDATE SET
  "manufacturer" = EXCLUDED."manufacturer",
  "model" = EXCLUDED."model",
  "model_year" = EXCLUDED."model_year",
  "engine_size" = EXCLUDED."engine_size",
  "variant" = EXCLUDED."variant",
  "market" = EXCLUDED."market",
  "language" = EXCLUDED."language",
  "supported" = true,
  "updated_at" = now();

CREATE TEMP TABLE "_rahal_curated_resolved" AS
SELECT c."id" AS "seed_id", m."id", c."manufacturer", c."model",
  c."model_year", c."engine_size", c."variant", c."market", c."language"
FROM "_rahal_curated_configurations" c
JOIN "motorcycle_configurations" m
  ON m."normalized_key" = lower(c."manufacturer") || '|' || lower(c."model") ||
    '|' || c."model_year"::text || '|' || lower(c."engine_size") || '|' ||
    lower(c."variant") || '|' || lower(c."market") || '|' || lower(c."language");

INSERT INTO "motorcycle_configuration_sources" ("configuration_id", "source_id")
SELECT "id", 'catalog-source-curated-2025'
FROM "_rahal_curated_resolved"
ON CONFLICT ("configuration_id", "source_id") DO NOTHING;

INSERT INTO "motorcycle_configuration_specs" (
  "configuration_id", "specs", "verification_status", "source_id"
)
SELECT "id", '{}'::jsonb, 'UNAVAILABLE', 'catalog-source-curated-2025'
FROM "_rahal_curated_resolved"
ON CONFLICT ("configuration_id") DO NOTHING;

INSERT INTO "motorcycle_configuration_images" (
  "configuration_id", "image_url", "license_status", "source_url", "source_id"
)
SELECT "id", NULL, 'UNAVAILABLE', NULL, 'catalog-source-curated-2025'
FROM "_rahal_curated_resolved"
ON CONFLICT ("configuration_id") DO NOTHING;

-- The source documents only that this row is internally curated; it does not
-- assert manufacturer verification or create a knowledge/provenance citation.
-- (No motorcycle_sources or knowledge profiles are seeded here.)

-- Retire every imported row from selectors.  Rows needed by existing data are
-- retained as unsupported identities, so old motorcycles and citations remain
-- resolvable without making those rows rider-visible.
UPDATE "motorcycle_configurations" c
SET "supported" = false, "updated_at" = now()
WHERE NOT EXISTS (
  SELECT 1 FROM "_rahal_curated_resolved" curated WHERE curated."id" = c."id"
);

-- Remove only genuinely obsolete identities.  The motorcycle-source match
-- covers provenance evidence whose schema predates an FK to configurations.
DELETE FROM "motorcycle_configurations" c
WHERE c."supported" = false
  AND NOT EXISTS (SELECT 1 FROM "motorcycles" m WHERE m."configuration_id" = c."id")
  AND NOT EXISTS (SELECT 1 FROM "motorcycle_knowledge_profiles" p WHERE p."configuration_id" = c."id")
  AND NOT EXISTS (SELECT 1 FROM "motorcycle_knowledge_aggregates" a WHERE a."configuration_id" = c."id")
  AND NOT EXISTS (
    SELECT 1 FROM "motorcycle_sources" s
    WHERE lower(s."manufacturer") = lower(c."manufacturer")
      AND lower(s."model") = lower(c."model")
      AND s."model_year" = c."model_year"
      AND lower(coalesce(s."engine_size", 'UNKNOWN')) = lower(c."engine_size")
      AND lower(coalesce(s."variant", 'UNKNOWN')) = lower(c."variant")
      AND lower(s."market") = lower(c."market")
      AND lower(s."language") = lower(c."language")
  )
  AND NOT EXISTS (
    SELECT 1 FROM "manufacturer_facts" f
    WHERE f."applicability" ->> 'manufacturer' = c."manufacturer"
      AND f."applicability" ->> 'model' = c."model"
      AND f."applicability" ->> 'modelYear' = c."model_year"::text
      AND coalesce(f."applicability" ->> 'engineSize', 'UNKNOWN') = c."engine_size"
      AND coalesce(f."applicability" ->> 'variant', 'UNKNOWN') = c."variant"
      AND coalesce(f."applicability" ->> 'market', 'UNKNOWN') = c."market"
      AND coalesce(f."applicability" ->> 'language', 'UNKNOWN') = c."language"
  );