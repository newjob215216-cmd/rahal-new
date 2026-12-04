ALTER TABLE "motorcycles"
  ADD COLUMN IF NOT EXISTS "purge_at" timestamptz;

CREATE INDEX IF NOT EXISTS "motorcycles_owner_deleted_purge_idx"
  ON "motorcycles" ("owner_id", "deleted_at", "purge_at");