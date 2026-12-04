CREATE TABLE IF NOT EXISTS "catalog_sources" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "url" text NOT NULL UNIQUE,
  "retrieved_at" timestamptz NOT NULL,
  "limitations" text NOT NULL,
  "provider" text DEFAULT 'NHTSA' NOT NULL,
  "source_version" text,
  "content_checksum" text,
  "license_status" text DEFAULT 'GOVERNMENT_DATA' NOT NULL,
  "status" text DEFAULT 'IMPORTED' NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "catalog_sources_status_check" CHECK ("status" in ('IMPORTED','MANUFACTURER_VERIFIED'))
);
ALTER TABLE "catalog_sources" ADD COLUMN IF NOT EXISTS "provider" text DEFAULT 'NHTSA' NOT NULL;
ALTER TABLE "catalog_sources" ADD COLUMN IF NOT EXISTS "source_version" text;
ALTER TABLE "catalog_sources" ADD COLUMN IF NOT EXISTS "content_checksum" text;
ALTER TABLE "catalog_sources" ADD COLUMN IF NOT EXISTS "license_status" text DEFAULT 'GOVERNMENT_DATA' NOT NULL;
CREATE TABLE IF NOT EXISTS "motorcycle_configuration_sources" (
  "configuration_id" text NOT NULL REFERENCES "motorcycle_configurations"("id") ON DELETE CASCADE,
  "source_id" text NOT NULL REFERENCES "catalog_sources"("id") ON DELETE RESTRICT,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_configuration_sources_unique" UNIQUE ("configuration_id","source_id")
);
CREATE TABLE IF NOT EXISTS "motorcycle_configuration_specs" (
  "configuration_id" text PRIMARY KEY NOT NULL REFERENCES "motorcycle_configurations"("id") ON DELETE CASCADE,
  "specs" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "verification_status" text DEFAULT 'IMPORTED' NOT NULL,
  "source_id" text REFERENCES "catalog_sources"("id") ON DELETE RESTRICT,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_configuration_specs_status_check" CHECK ("verification_status" in ('IMPORTED','MANUFACTURER_VERIFIED','UNAVAILABLE'))
);
CREATE TABLE IF NOT EXISTS "motorcycle_configuration_images" (
  "configuration_id" text PRIMARY KEY NOT NULL REFERENCES "motorcycle_configurations"("id") ON DELETE CASCADE,
  "image_url" text,
  "license_status" text DEFAULT 'UNAVAILABLE' NOT NULL,
  "source_url" text,
  "source_id" text REFERENCES "catalog_sources"("id") ON DELETE RESTRICT,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_configuration_images_license_check" CHECK ("license_status" in ('LICENSED','UNAVAILABLE','UNKNOWN')),
  CONSTRAINT "motorcycle_configuration_images_url_check" CHECK ("image_url" is null or "image_url" ~ '^https?://')
);