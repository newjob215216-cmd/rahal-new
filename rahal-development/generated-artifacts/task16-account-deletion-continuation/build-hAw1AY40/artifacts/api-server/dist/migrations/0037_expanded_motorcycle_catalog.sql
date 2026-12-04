-- Additive expansion of the curated catalog.  This migration never retires or
-- deletes an identity: existing imported rows and all dependent evidence remain
-- resolvable.  The normalized seven-dimensional key is the identity boundary.
CREATE INDEX IF NOT EXISTS "motorcycle_configurations_exact_lookup_idx"
  ON "motorcycle_configurations" (
    "manufacturer", "model", "model_year", "engine_size",
    "variant", "market", "language"
  );

INSERT INTO "catalog_sources" (
  "id", "name", "url", "retrieved_at", "limitations", "provider",
  "source_version", "content_checksum", "license_status", "status"
) VALUES (
  'catalog-source-curated-expansion-2026',
  'RAHAL expanded curated motorcycle catalog',
  'https://rahal.app/catalog/curated/expansion-2026',
  TIMESTAMPTZ '2026-01-01 00:00:00+00',
  'An internally curated representative catalog covering major, regional, and specialized manufacturers. It is not manufacturer-verified, exhaustive, or a regional model listing.',
  'RAHAL', 'curated-expansion-2026.1',
  'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
  'UNKNOWN', 'IMPORTED'
) ON CONFLICT ("id") DO UPDATE SET
  "name" = EXCLUDED."name",
  "limitations" = EXCLUDED."limitations",
  "source_version" = EXCLUDED."source_version",
  "license_status" = EXCLUDED."license_status",
  "status" = EXCLUDED."status";

-- manufacturer, model, engine size, variant, market, language, first year,
-- last year.  Years are bounded to the 2000-2026 catalog horizon.
CREATE TEMP TABLE "_rahal_expanded_catalog_manifest" (
  "manufacturer" text NOT NULL, "model" text NOT NULL, "engine_size" text NOT NULL,
  "variant" text NOT NULL, "market" text NOT NULL, "language" text NOT NULL,
  "start_year" integer NOT NULL, "end_year" integer NOT NULL
) ON COMMIT DROP;

INSERT INTO "_rahal_expanded_catalog_manifest" VALUES
  ('Honda','CBR1000RR','999cc','Standard','GLOBAL','en',2017,2026),
  ('Honda','Africa Twin','1084cc','Adventure Sports','GLOBAL','en',2020,2026),
  ('Yamaha','YZF-R6','599cc','Standard','GLOBAL','en',2000,2020),
  ('Yamaha','Tenere 700','689cc','Standard','GLOBAL','en',2019,2026),
  ('Kawasaki','Ninja ZX-6R','636cc','Standard','GLOBAL','en',2019,2026),
  ('Suzuki','Hayabusa','1340cc','Standard','GLOBAL','en',2021,2026),
  ('BMW','S 1000 RR','999cc','Standard','GLOBAL','en',2010,2026),
  ('Ducati','Monster','937cc','Standard','GLOBAL','en',2021,2026),
  ('KTM','1290 Super Adventure','1301cc','Standard','GLOBAL','en',2021,2024),
  ('Triumph','Bonneville T120','1200cc','Standard','GLOBAL','en',2016,2026),
  ('Aprilia','Tuono V4','1077cc','Standard','GLOBAL','en',2015,2026),
  ('Harley-Davidson','Street Glide','1868cc','Standard','GLOBAL','en',2017,2023),
  ('Royal Enfield','Classic 350','349cc','Standard','GLOBAL','en',2021,2026),
  ('CFMOTO','800MT','799cc','Standard','GLOBAL','en',2021,2026),
  ('Benelli','TRK 502','500cc','Standard','GLOBAL','en',2017,2026),
  ('Kymco','AK 550','550cc','Standard','GLOBAL','en',2017,2026),
  ('SYM','Maxsym TL','465cc','Standard','GLOBAL','en',2019,2026),
  ('Piaggio','Beverly 300','UNKNOWN','Standard','GLOBAL','en',2009,2026),
  ('Vespa','Primavera 150','155cc','Standard','GLOBAL','en',2013,2026),
  ('Husqvarna','Norden 901','889cc','Standard','GLOBAL','en',2022,2026),
  ('Indian','Chief','1890cc','Standard','GLOBAL','en',2014,2026),
  ('Moto Guzzi','V7','853cc','Standard','GLOBAL','en',2021,2026),
  ('MV Agusta','Brutale 800','798cc','Standard','GLOBAL','en',2013,2026),
  ('Zero','SR/F','110 kW','Standard','GLOBAL','en',2019,2026),
  ('Can-Am','Spyder RT','1330cc','Standard','GLOBAL','en',2014,2026),
  ('BSA','Gold Star','652cc','Standard','GLOBAL','en',2022,2026),
  ('Norton','Commando 961','UNKNOWN','Standard','GLOBAL','en',2009,2022);

-- The manifest intentionally contains two exact identities for Africa Twin
-- 2024, making the additional variant dimension observable to selectors.
INSERT INTO "_rahal_expanded_catalog_manifest" VALUES
  ('Honda','Africa Twin','1084cc','Standard','GLOBAL','en',2020,2026);

INSERT INTO "motorcycle_configurations" (
  "id", "manufacturer", "model", "model_year", "engine_size", "variant",
  "market", "language", "normalized_key", "supported"
)
SELECT
  'expanded-' || trim(both '-' from regexp_replace(lower(m."manufacturer" || '-' || m."model"), '[^a-z0-9]+', '-', 'g')) ||
    '-' || y || '-' || lower(regexp_replace(m."variant", '[^a-zA-Z0-9]+', '-', 'g')),
  m."manufacturer", m."model", y, m."engine_size", m."variant", m."market", m."language",
  lower(m."manufacturer") || '|' || lower(m."model") || '|' || y::text || '|' ||
    lower(m."engine_size") || '|' || lower(m."variant") || '|' ||
    lower(m."market") || '|' || lower(m."language"), true
FROM "_rahal_expanded_catalog_manifest" m
CROSS JOIN LATERAL generate_series(m."start_year", m."end_year") y
ON CONFLICT ("normalized_key") DO UPDATE SET
  "supported" = true, "updated_at" = now();

CREATE TEMP TABLE "_rahal_expanded_catalog_resolved" AS
SELECT c."id", c."normalized_key"
FROM "motorcycle_configurations" c
WHERE c."normalized_key" IN (
  SELECT lower(m."manufacturer") || '|' || lower(m."model") || '|' || y::text || '|' ||
    lower(m."engine_size") || '|' || lower(m."variant") || '|' ||
    lower(m."market") || '|' || lower(m."language")
  FROM "_rahal_expanded_catalog_manifest" m
  CROSS JOIN LATERAL generate_series(m."start_year", m."end_year") y
);

INSERT INTO "motorcycle_configuration_sources" ("configuration_id", "source_id")
SELECT "id", 'catalog-source-curated-expansion-2026'
FROM "_rahal_expanded_catalog_resolved"
ON CONFLICT ("configuration_id", "source_id") DO NOTHING;

-- Do not overwrite manufacturer-verified/licensed metadata on a rerun.
INSERT INTO "motorcycle_configuration_specs" (
  "configuration_id", "specs", "verification_status", "source_id"
)
SELECT "id", '{}'::jsonb, 'UNAVAILABLE', 'catalog-source-curated-expansion-2026'
FROM "_rahal_expanded_catalog_resolved"
ON CONFLICT ("configuration_id") DO NOTHING;

INSERT INTO "motorcycle_configuration_images" (
  "configuration_id", "image_url", "license_status", "source_url", "source_id"
)
SELECT "id", NULL, 'UNAVAILABLE', NULL, 'catalog-source-curated-expansion-2026'
FROM "_rahal_expanded_catalog_resolved"
ON CONFLICT ("configuration_id") DO NOTHING;

DO $$
DECLARE expected_manufacturers integer;
DECLARE actual_manufacturers integer;
DECLARE expected_configurations integer;
DECLARE actual_configurations integer;
BEGIN
  SELECT count(DISTINCT "manufacturer"),
         count(DISTINCT lower("manufacturer") || '|' || lower("model") || '|' ||
           y::text || '|' || lower("engine_size") || '|' || lower("variant") || '|' ||
           lower("market") || '|' || lower("language"))
    INTO expected_manufacturers, expected_configurations
    FROM "_rahal_expanded_catalog_manifest"
    CROSS JOIN LATERAL generate_series("start_year", "end_year") y;
  SELECT count(DISTINCT "manufacturer"), count(*)
    INTO actual_manufacturers, actual_configurations
    FROM "motorcycle_configurations" c
    WHERE c."normalized_key" IN (SELECT "normalized_key" FROM "_rahal_expanded_catalog_resolved");
  IF actual_manufacturers <> expected_manufacturers THEN
    RAISE EXCEPTION 'Expanded catalog manifest manufacturer assertion failed: expected %, found %',
      expected_manufacturers, actual_manufacturers;
  END IF;
  IF actual_configurations <> expected_configurations THEN
    RAISE EXCEPTION 'Expanded catalog manifest configuration assertion failed: expected %, found %',
      expected_configurations, actual_configurations;
  END IF;
END $$;