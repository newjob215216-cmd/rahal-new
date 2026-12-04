-- Phase 12: additive Workshop Network and verification foundation.
-- Bearer QR values are never stored; only SHA-256 digests are persisted.
CREATE TABLE IF NOT EXISTS "workshops" (
  "id" text PRIMARY KEY NOT NULL,
  "public_id" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "business_type" text,
  "description" text,
  "phone" text,
  "email" text,
  "website" text,
  "address" text,
  "city" text,
  "country" text,
  "latitude" numeric(9,6),
  "longitude" numeric(9,6),
  "opening_info" jsonb,
  "supported_services" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "supported_manufacturers" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "supported_models" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "verification_status" text NOT NULL DEFAULT 'UNVERIFIED',
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "workshops_public_id_unique" UNIQUE ("public_id"),
  CONSTRAINT "workshops_public_id_format_check" CHECK ("public_id" ~ '^RAHAL-WS-[A-F0-9]{32}$'),
  CONSTRAINT "workshops_verification_status_check" CHECK ("verification_status" IN ('UNVERIFIED','PENDING','VERIFIED')),
  CONSTRAINT "workshops_location_check" CHECK (("latitude" IS NULL AND "longitude" IS NULL) OR ("latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "workshops_public_location_idx" ON "workshops" ("city","country");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "workshop_admins" (
  "workshop_id" text NOT NULL REFERENCES "workshops"("id"),
  "user_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "role" text NOT NULL DEFAULT 'WORKSHOP_ADMIN',
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "workshop_admins_role_check" CHECK ("role" IN ('WORKSHOP_ADMIN','WORKSHOP_OWNER')),
  CONSTRAINT "workshop_admins_workshop_user_unique" UNIQUE ("workshop_id","user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "workshop_qr_credentials" (
  "id" text PRIMARY KEY NOT NULL,
  "workshop_id" text NOT NULL REFERENCES "workshops"("id"),
  "credential_hash" text NOT NULL,
  "status" text NOT NULL DEFAULT 'ACTIVE',
  "created_by" text REFERENCES "rahal_users"("id"),
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "revoked_at" timestamp with time zone,
  CONSTRAINT "workshop_qr_credentials_credential_hash_unique" UNIQUE ("credential_hash"),
  CONSTRAINT "workshop_qr_credentials_status_check" CHECK ("status" IN ('ACTIVE','REVOKED','ROTATED')),
  CONSTRAINT "workshop_qr_credentials_hash_check" CHECK ("credential_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "workshop_qr_credentials_workshop_status_idx" ON "workshop_qr_credentials" ("workshop_id","status");
--> statement-breakpoint
ALTER TABLE "maintenance_records"
  ADD COLUMN IF NOT EXISTS "workshop_id" text,
  ADD COLUMN IF NOT EXISTS "provenance" text NOT NULL DEFAULT 'UNKNOWN';
--> statement-breakpoint
DO $phase12$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenance_records_workshop_fk') THEN
    ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_workshop_fk"
      FOREIGN KEY ("workshop_id") REFERENCES "workshops"("id");
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenance_records_provenance_check') THEN
    ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_provenance_check"
      CHECK ("provenance" IN ('SELF_REPORTED','WORKSHOP_ASSOCIATED','DOCUMENT_VERIFIED','WORKSHOP_VERIFIED','MIXED_EVIDENCE','UNKNOWN'));
  END IF;
END
$phase12$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "maintenance_records_workshop_idx" ON "maintenance_records" ("workshop_id","completed_at");