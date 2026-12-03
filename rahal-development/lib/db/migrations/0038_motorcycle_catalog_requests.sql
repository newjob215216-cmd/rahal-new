CREATE TABLE IF NOT EXISTS "motorcycle_catalog_requests" (
  "id" text PRIMARY KEY NOT NULL,
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "request_id" text NOT NULL,
  "manufacturer" text NOT NULL,
  "model" text NOT NULL,
  "model_year" integer NOT NULL,
  "engine_size" text DEFAULT 'UNKNOWN' NOT NULL,
  "variant" text DEFAULT 'UNKNOWN' NOT NULL,
  "market" text DEFAULT 'UNKNOWN' NOT NULL,
  "language" text DEFAULT 'UNKNOWN' NOT NULL,
  "notes" text,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "resolution_configuration_id" text REFERENCES "motorcycle_configurations"("id") ON DELETE SET NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "motorcycle_catalog_requests_year_check" CHECK ("model_year" BETWEEN 1885 AND 2200),
  CONSTRAINT "motorcycle_catalog_requests_status_check" CHECK ("status" IN ('PENDING', 'REVIEWING', 'RESOLVED', 'REJECTED')),
  CONSTRAINT "motorcycle_catalog_requests_identity_check" CHECK (
    length(trim("manufacturer")) > 0 AND length(trim("model")) > 0
    AND length(trim("engine_size")) > 0 AND length(trim("variant")) > 0
    AND length(trim("market")) > 0 AND length(trim("language")) > 0
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS "motorcycle_catalog_requests_owner_request_unique"
  ON "motorcycle_catalog_requests" ("owner_id", "request_id");
CREATE INDEX IF NOT EXISTS "motorcycle_catalog_requests_owner_created_idx"
  ON "motorcycle_catalog_requests" ("owner_id", "created_at");
CREATE INDEX IF NOT EXISTS "motorcycle_catalog_requests_status_idx"
  ON "motorcycle_catalog_requests" ("status", "created_at");