-- Production billing lifecycle metadata. Provider secrets and raw purchase
-- tokens are deliberately never persisted.
ALTER TABLE "billing_purchases"
  ADD COLUMN IF NOT EXISTS "provider_environment" text NOT NULL DEFAULT 'PRODUCTION';
ALTER TABLE "billing_events"
  ADD COLUMN IF NOT EXISTS "provider_environment" text NOT NULL DEFAULT 'PRODUCTION',
  ADD COLUMN IF NOT EXISTS "processing_status" text NOT NULL DEFAULT 'PROCESSED',
  ADD COLUMN IF NOT EXISTS "attempt_count" integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "received_at" timestamp with time zone NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS "last_error_code" text;
--> statement-breakpoint
DO $billing_production_constraints$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_events_processing_status_check') THEN
    ALTER TABLE "billing_events" ADD CONSTRAINT "billing_events_processing_status_check"
      CHECK ("processing_status" IN ('PROCESSED', 'REJECTED', 'FAILED'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_events_attempt_count_check') THEN
    ALTER TABLE "billing_events" ADD CONSTRAINT "billing_events_attempt_count_check"
      CHECK ("attempt_count" >= 0);
  END IF;
END
$billing_production_constraints$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "billing_events_processing_idx"
  ON "billing_events" ("provider", "processing_status", "received_at");