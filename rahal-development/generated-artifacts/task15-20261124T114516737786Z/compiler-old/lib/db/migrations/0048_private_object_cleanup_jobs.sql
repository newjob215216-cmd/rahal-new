CREATE TABLE IF NOT EXISTS "private_object_cleanup_jobs" (
  "id" text PRIMARY KEY,
  "object_path" text NOT NULL UNIQUE,
  "owner_scope" text,
  "object_type" text NOT NULL,
  "reason" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "attempts" integer NOT NULL DEFAULT 0,
  "next_retry_at" timestamptz NOT NULL DEFAULT now(),
  "last_error" text,
  "completed_at" timestamptz,
  "terminal_at" timestamptz,
  "lease_token" text,
  "lease_until" timestamptz,
  "status" text NOT NULL DEFAULT 'PENDING',
  CONSTRAINT "private_object_cleanup_jobs_attempts_check" CHECK ("attempts" >= 0),
  CONSTRAINT "private_object_cleanup_jobs_status_check" CHECK ("status" IN ('PENDING', 'PROCESSING', 'COMPLETED', 'TERMINAL')),
  CONSTRAINT "private_object_cleanup_jobs_processing_lease_check"
    CHECK ("status" <> 'PROCESSING' OR ("lease_token" IS NOT NULL AND "lease_until" IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS "private_object_cleanup_jobs_status_next_retry_idx"
  ON "private_object_cleanup_jobs" ("status", "next_retry_at");