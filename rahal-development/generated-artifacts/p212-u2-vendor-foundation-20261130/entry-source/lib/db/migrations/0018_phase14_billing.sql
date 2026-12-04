-- Phase 14: server-authoritative billing foundation.
-- Provider credentials and payment secrets are deliberately not persisted.
ALTER TABLE "motorcycles" ADD COLUMN IF NOT EXISTS "garage_access_type" text;
DO $phase14_motorcycle_constraint$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'motorcycles_garage_access_type_check') THEN
    ALTER TABLE "motorcycles" ADD CONSTRAINT "motorcycles_garage_access_type_check"
      CHECK ("garage_access_type" IS NULL OR "garage_access_type" IN ('OWNED', 'SUBSCRIPTION_ONLY'));
  END IF;
END
$phase14_motorcycle_constraint$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "billing_subscriptions" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL,
  "provider" text NOT NULL,
  "provider_subscription_id" text NOT NULL,
  "product_id" text NOT NULL,
  "status" text NOT NULL,
  "current_period_ends_at" timestamp with time zone,
  "canceled_at" timestamp with time zone,
  "provider_event_time" timestamp with time zone NOT NULL,
  "provider_event_version" bigint DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "billing_subscriptions_status_check" CHECK ("status" IN ('ACTIVE', 'GRACE_PERIOD', 'PAST_DUE', 'CANCELED', 'EXPIRED', 'REVOKED'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "billing_entitlements" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL,
  "kind" text NOT NULL,
  "source_type" text NOT NULL,
  "source_id" text NOT NULL,
  "quantity" integer DEFAULT 1 NOT NULL,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "valid_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "billing_entitlements_kind_check" CHECK ("kind" IN ('included_garage', 'purchased_garage_slots', 'plus_subscription', 'premium_ai')),
  CONSTRAINT "billing_entitlements_source_type_check" CHECK ("source_type" IN ('SYSTEM', 'SUBSCRIPTION', 'PURCHASE')),
  CONSTRAINT "billing_entitlements_status_check" CHECK ("status" IN ('ACTIVE', 'REVOKED')),
  CONSTRAINT "billing_entitlements_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "billing_entitlements_subscription_expiry_check" CHECK ("source_type" <> 'SUBSCRIPTION' OR "valid_until" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "billing_purchases" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL,
  "provider" text NOT NULL,
  "provider_transaction_id" text NOT NULL,
  "original_transaction_id" text,
  "product_id" text NOT NULL,
  "purchase_type" text NOT NULL,
  "quantity" integer DEFAULT 1 NOT NULL,
  "status" text DEFAULT 'ACTIVE' NOT NULL,
  "purchased_at" timestamp with time zone NOT NULL,
  "revoked_at" timestamp with time zone,
  "provider_event_time" timestamp with time zone NOT NULL,
  "provider_event_version" bigint DEFAULT 0 NOT NULL,
  "safe_metadata" jsonb,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "billing_purchases_type_check" CHECK ("purchase_type" IN ('GARAGE_SLOT', 'PLUS_SUBSCRIPTION')),
  CONSTRAINT "billing_purchases_status_check" CHECK ("status" IN ('ACTIVE', 'REFUNDED', 'REVOKED')),
  CONSTRAINT "billing_purchases_quantity_check" CHECK ("quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "billing_events" (
  "id" text PRIMARY KEY NOT NULL,
  "provider" text NOT NULL,
  "provider_event_id" text NOT NULL,
  "provider_transaction_id" text,
  "user_id" text,
  "event_type" text NOT NULL,
  "provider_event_time" timestamp with time zone NOT NULL,
  "provider_event_version" bigint DEFAULT 0 NOT NULL,
  "payload_hash" text NOT NULL,
  "processed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $phase14_constraints$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_subscriptions_user_fk') THEN
    ALTER TABLE "billing_subscriptions" ADD CONSTRAINT "billing_subscriptions_user_fk"
      FOREIGN KEY ("user_id") REFERENCES "rahal_users"("id") ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_entitlements_user_fk') THEN
    ALTER TABLE "billing_entitlements" ADD CONSTRAINT "billing_entitlements_user_fk"
      FOREIGN KEY ("user_id") REFERENCES "rahal_users"("id") ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_purchases_user_fk') THEN
    ALTER TABLE "billing_purchases" ADD CONSTRAINT "billing_purchases_user_fk"
      FOREIGN KEY ("user_id") REFERENCES "rahal_users"("id") ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'billing_events_user_fk') THEN
    ALTER TABLE "billing_events" ADD CONSTRAINT "billing_events_user_fk"
      FOREIGN KEY ("user_id") REFERENCES "rahal_users"("id") ON DELETE SET NULL;
  END IF;
END
$phase14_constraints$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "billing_subscriptions_provider_reference_unique"
  ON "billing_subscriptions" ("provider", "provider_subscription_id");
CREATE INDEX IF NOT EXISTS "billing_subscriptions_user_status_idx"
  ON "billing_subscriptions" ("user_id", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "billing_entitlements_user_source_kind_unique"
  ON "billing_entitlements" ("user_id", "source_type", "source_id", "kind");
CREATE INDEX IF NOT EXISTS "billing_entitlements_user_kind_status_idx"
  ON "billing_entitlements" ("user_id", "kind", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "billing_purchases_provider_transaction_unique"
  ON "billing_purchases" ("provider", "provider_transaction_id");
CREATE INDEX IF NOT EXISTS "billing_purchases_user_status_idx"
  ON "billing_purchases" ("user_id", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "billing_events_provider_event_unique"
  ON "billing_events" ("provider", "provider_event_id");
CREATE INDEX IF NOT EXISTS "billing_events_transaction_time_idx"
  ON "billing_events" ("provider_transaction_id", "provider_event_time");