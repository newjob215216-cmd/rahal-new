-- RAHAL Phase 1: additive synchronization foundation.
-- This migration intentionally does not drop, rewrite, or delete existing rows.
CREATE TABLE IF NOT EXISTS "sync_operations" (
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "operation_id" text NOT NULL,
  "request_hash" text NOT NULL,
  "status" text NOT NULL DEFAULT 'applied',
  "response" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "sync_operations_owner_operation_unique" UNIQUE ("owner_id", "operation_id")
);
CREATE INDEX IF NOT EXISTS "sync_operations_owner_idx" ON "sync_operations" ("owner_id", "created_at");
CREATE TABLE IF NOT EXISTS "sync_changes" (
  "cursor" bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "entity_type" text NOT NULL,
  "entity_id" text NOT NULL,
  "operation" text NOT NULL,
  "revision" integer NOT NULL,
  "payload" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "sync_changes_owner_cursor_idx" ON "sync_changes" ("owner_id", "cursor");
CREATE INDEX IF NOT EXISTS "sync_changes_owner_entity_idx" ON "sync_changes" ("owner_id", "entity_type", "entity_id");
ALTER TABLE "motorcycles" ADD COLUMN IF NOT EXISTS "revision" integer NOT NULL DEFAULT 1;
ALTER TABLE "motorcycles" ADD COLUMN IF NOT EXISTS "deleted_at" timestamptz;
CREATE TABLE IF NOT EXISTS "sync_owner_state" (
  "owner_id" text PRIMARY KEY REFERENCES "rahal_users"("id"),
  "clear_epoch" integer NOT NULL DEFAULT 0,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "sync_entities" (
  "owner_id" text NOT NULL REFERENCES "rahal_users"("id"),
  "entity_type" text NOT NULL,
  "entity_id" text NOT NULL,
  "revision" integer NOT NULL DEFAULT 1,
  "clear_epoch" integer NOT NULL DEFAULT 0,
  "deleted_at" timestamptz,
  "payload" jsonb,
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "sync_entities_owner_type_id_unique" UNIQUE ("owner_id", "entity_type", "entity_id")
);
CREATE INDEX IF NOT EXISTS "sync_entities_owner_idx" ON "sync_entities" ("owner_id", "entity_type");