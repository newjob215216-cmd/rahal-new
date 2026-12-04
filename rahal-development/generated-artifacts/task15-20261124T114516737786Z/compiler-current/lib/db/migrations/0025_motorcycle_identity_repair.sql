-- 0023 was already recorded in some development databases before its
-- motorcycle identity ALTER statements were added. Repair those databases
-- without editing or replaying an applied migration.
ALTER TABLE "motorcycles"
  ADD COLUMN IF NOT EXISTS "identity_type" text DEFAULT 'LEGACY_FREEFORM' NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'motorcycles_identity_type_check'
  ) THEN
    ALTER TABLE "motorcycles"
      ADD CONSTRAINT "motorcycles_identity_type_check"
      CHECK ("identity_type" in ('CATALOG','LEGACY_FREEFORM'));
  END IF;
END $$;