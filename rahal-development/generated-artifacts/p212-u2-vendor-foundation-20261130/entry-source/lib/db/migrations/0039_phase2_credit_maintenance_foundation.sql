-- Phase 2: exact credit tiers and maintenance evidence provenance.
ALTER TABLE "ai_credit_accounts"
  DROP CONSTRAINT IF EXISTS "ai_credit_accounts_allowance_check";
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_allowance_check"
  CHECK ("allowance" IN (30, 130));
UPDATE "ai_credit_accounts" SET "allowance" = 130
  WHERE "plan" = 'PLUS' AND "allowance" = 100;
INSERT INTO "ai_credit_costs" ("operation", "cost", "enabled")
  VALUES ('RECEIPT_OCR', 5, true)
  ON CONFLICT ("operation") DO UPDATE SET "cost" = 5, "enabled" = true;
ALTER TABLE "maintenance_records"
  ADD COLUMN IF NOT EXISTS "evidence_tier" text NOT NULL DEFAULT 'SELF_REPORTED',
  ADD COLUMN IF NOT EXISTS "receipt_date" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "invoice_fingerprint" text,
  ADD COLUMN IF NOT EXISTS "ocr_evidence" jsonb;
ALTER TABLE "maintenance_records"
  ADD CONSTRAINT "maintenance_records_evidence_tier_check"
  CHECK ("evidence_tier" IN ('VERIFIED_OCR', 'SELF_REPORTED'));
CREATE UNIQUE INDEX IF NOT EXISTS "maintenance_records_invoice_fingerprint_unique"
  ON "maintenance_records" ("invoice_fingerprint")
  WHERE "invoice_fingerprint" IS NOT NULL;