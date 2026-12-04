ALTER TABLE "ai_media_requests"
  ADD COLUMN IF NOT EXISTS "cleanup_attempts" integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "cleanup_next_at" timestamptz,
  ADD COLUMN IF NOT EXISTS "cleanup_last_attempt_at" timestamptz;