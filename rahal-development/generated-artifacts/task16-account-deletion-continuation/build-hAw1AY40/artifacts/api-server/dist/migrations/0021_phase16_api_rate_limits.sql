-- Phase 16: distributed API rate-limit windows.
-- Rows are fixed-window counters keyed by an account/IP/family tuple. The
-- API periodically removes rows older than one window; the indexed timestamp
-- keeps that cleanup bounded and safe across replicas.
CREATE TABLE IF NOT EXISTS "api_rate_limit_windows" (
  "key" text NOT NULL,
  "window_started_at" timestamp with time zone NOT NULL,
  "hits" integer DEFAULT 0 NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "api_rate_limit_windows_hits_check" CHECK ("hits" > 0),
  CONSTRAINT "api_rate_limit_windows_pk" PRIMARY KEY ("key", "window_started_at")
);
CREATE INDEX IF NOT EXISTS "api_rate_limit_windows_updated_idx"
  ON "api_rate_limit_windows" ("updated_at");