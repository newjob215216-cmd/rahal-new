CREATE TABLE IF NOT EXISTS "ai_receipt_proposals" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE CASCADE,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id") ON DELETE CASCADE,
  "request_id" text NOT NULL,
  "request_hash" text NOT NULL,
  "object_path" text NOT NULL,
  "expected_revision" integer NOT NULL,
  "credit_operation_id" text REFERENCES "ai_credit_operations"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'PENDING',
  "ocr_data" jsonb NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "ai_receipt_proposals_status_check" CHECK ("status" IN ('PROCESSING', 'PENDING', 'COMMITTED', 'CANCELLED', 'EXPIRED', 'FAILED'))
);
CREATE UNIQUE INDEX IF NOT EXISTS "ai_receipt_proposals_user_request_unique" ON "ai_receipt_proposals" ("user_id", "request_id");
CREATE INDEX IF NOT EXISTS "ai_receipt_proposals_owner_status_idx" ON "ai_receipt_proposals" ("user_id", "status", "expires_at");