CREATE TABLE IF NOT EXISTS "catalog_import_runs" (
  "id" text PRIMARY KEY NOT NULL,
  "source_id" text NOT NULL REFERENCES "catalog_sources"("id") ON DELETE restrict,
  "mode" text DEFAULT 'prioritized' NOT NULL,
  "from_year" integer NOT NULL,
  "to_year" integer NOT NULL,
  "status" text DEFAULT 'RUNNING' NOT NULL,
  "requested_task_count" integer DEFAULT 0 NOT NULL,
  "inserted_count" integer DEFAULT 0 NOT NULL,
  "skipped_count" integer DEFAULT 0 NOT NULL,
  "failed_task_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  "finished_at" timestamptz,
  CONSTRAINT "catalog_import_runs_year_range_check" CHECK ("from_year" between 1885 and 2200 and "to_year" between "from_year" and 2200),
  CONSTRAINT "catalog_import_runs_status_check" CHECK ("status" in ('RUNNING', 'COMPLETED', 'FAILED', 'PARTIAL'))
);
CREATE INDEX IF NOT EXISTS "catalog_import_runs_source_status_idx" ON "catalog_import_runs" ("source_id", "status");
CREATE TABLE IF NOT EXISTS "catalog_import_tasks" (
  "id" text PRIMARY KEY NOT NULL,
  "run_id" text NOT NULL REFERENCES "catalog_import_runs"("id") ON DELETE cascade,
  "make_id" integer NOT NULL,
  "make_name" text NOT NULL,
  "model_year" integer NOT NULL,
  "status" text DEFAULT 'PENDING' NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "response_checksum" text,
  "result_count" integer DEFAULT 0 NOT NULL,
  "inserted_count" integer DEFAULT 0 NOT NULL,
  "skipped_count" integer DEFAULT 0 NOT NULL,
  "error" text,
  "started_at" timestamptz,
  "finished_at" timestamptz,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "catalog_import_tasks_run_make_year_unique" UNIQUE ("run_id", "make_id", "model_year"),
  CONSTRAINT "catalog_import_tasks_status_check" CHECK ("status" in ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED')),
  CONSTRAINT "catalog_import_tasks_year_check" CHECK ("model_year" between 1885 and 2200)
);
CREATE INDEX IF NOT EXISTS "catalog_import_tasks_run_status_idx" ON "catalog_import_tasks" ("run_id", "status");