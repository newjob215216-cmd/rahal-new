-- Phase 15: server-authoritative AI credits and secure media analysis receipts.
CREATE TABLE IF NOT EXISTS "ai_credit_accounts" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE CASCADE,
  "plan" text DEFAULT 'FREE' NOT NULL,
  "period_started_at" timestamp with time zone NOT NULL,
  "period_ends_at" timestamp with time zone NOT NULL,
  "allowance" integer DEFAULT 30 NOT NULL,
  "grant_total" integer DEFAULT 30 NOT NULL,
  "balance" integer DEFAULT 0 NOT NULL,
  "reserved" integer DEFAULT 0 NOT NULL,
  "welcome_granted" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "ai_credit_accounts_plan_check" CHECK ("plan" IN ('FREE', 'PLUS')),
  CONSTRAINT "ai_credit_accounts_allowance_check" CHECK ("allowance" IN (30, 100)),
  CONSTRAINT "ai_credit_accounts_grant_total_check" CHECK ("grant_total" >= 0),
  CONSTRAINT "ai_credit_accounts_balance_check" CHECK ("balance" >= 0),
  CONSTRAINT "ai_credit_accounts_reserved_check" CHECK ("reserved" >= 0),
  CONSTRAINT "ai_credit_accounts_period_check" CHECK ("period_ends_at" > "period_started_at")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ai_credit_accounts_user_unique" ON "ai_credit_accounts" ("user_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_credit_costs" (
  "operation" text PRIMARY KEY NOT NULL,
  "cost" integer NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "ai_credit_costs_cost_check" CHECK ("cost" > 0 AND "cost" <= 100)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_credit_operations" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE CASCADE,
  "request_id" text NOT NULL,
  "request_hash" text NOT NULL DEFAULT '',
  "operation" text NOT NULL,
  "cost" integer NOT NULL,
  "status" text DEFAULT 'RESERVED' NOT NULL,
  "motorcycle_id" text REFERENCES "motorcycles"("id") ON DELETE SET NULL,
  "conversation_id" text REFERENCES "ai_conversations"("id") ON DELETE SET NULL,
  "response" jsonb,
  "error_code" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "committed_at" timestamp with time zone,
  "refunded_at" timestamp with time zone,
  CONSTRAINT "ai_credit_operations_cost_check" CHECK ("cost" > 0),
  CONSTRAINT "ai_credit_operations_status_check" CHECK ("status" IN ('RESERVED', 'COMMITTED', 'REFUNDED'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "ai_credit_operations_user_request_unique" ON "ai_credit_operations" ("user_id", "request_id");
CREATE INDEX IF NOT EXISTS "ai_credit_operations_user_created_idx" ON "ai_credit_operations" ("user_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_credit_ledger" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE CASCADE,
  "operation_id" text REFERENCES "ai_credit_operations"("id") ON DELETE SET NULL,
  "entry_type" text NOT NULL,
  "amount" integer NOT NULL,
  "balance_after" integer NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "ai_credit_ledger_entry_type_check" CHECK ("entry_type" IN ('PERIOD_GRANT', 'WELCOME_GRANT', 'RESERVE', 'COMMIT', 'REFUND')),
  CONSTRAINT "ai_credit_ledger_balance_check" CHECK ("balance_after" >= 0)
);
CREATE INDEX IF NOT EXISTS "ai_credit_ledger_user_created_idx" ON "ai_credit_ledger" ("user_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_media_requests" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE CASCADE,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id") ON DELETE CASCADE,
  "request_id" text NOT NULL,
  "media_type" text NOT NULL,
  "request_hash" text DEFAULT '' NOT NULL,
  "object_path" text,
  "status" text DEFAULT 'UNAVAILABLE' NOT NULL,
  "cleanup_status" text DEFAULT 'NOT_REQUIRED' NOT NULL,
  "result" jsonb,
  "error_code" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "completed_at" timestamp with time zone,
  CONSTRAINT "ai_media_requests_type_check" CHECK ("media_type" IN ('IMAGE', 'DOCUMENT', 'SOUND', 'VOICE')),
  CONSTRAINT "ai_media_requests_status_check" CHECK ("status" IN ('PENDING', 'COMPLETED', 'FAILED', 'UNAVAILABLE')),
  CONSTRAINT "ai_media_requests_cleanup_status_check" CHECK ("cleanup_status" IN ('NOT_REQUIRED', 'SCHEDULED', 'COMPLETED', 'FAILED'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "ai_media_requests_user_request_unique" ON "ai_media_requests" ("user_id", "request_id");
CREATE INDEX IF NOT EXISTS "ai_media_requests_owner_motorcycle_idx" ON "ai_media_requests" ("user_id", "motorcycle_id", "created_at");
--> statement-breakpoint
INSERT INTO "ai_credit_costs" ("operation", "cost") VALUES
  ('TEXT_SIMPLE', 1), ('TEXT_MANUFACTURER', 2), ('IMAGE_ANALYSIS', 3),
  ('DASHBOARD_IMAGE', 3), ('DOCUMENT_ANALYSIS', 5), ('SOUND_ANALYSIS', 5),
  ('ADVANCED_MULTI_SOURCE', 5), ('VOICE_TRANSCRIPTION', 1)
ON CONFLICT ("operation") DO NOTHING;