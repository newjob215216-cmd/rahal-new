-- Additive, deliberately non-terminal first slice. COMPLETED is not an
-- available account state until retained/shared/provider dispositions exist.
CREATE TABLE account_deletion_requests (
  id text PRIMARY KEY,
  user_id text NOT NULL UNIQUE REFERENCES rahal_users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'REQUESTED'
    CHECK (status IN ('REQUESTED','PROCESSING','ACTION_REQUIRED','BLOCKED','FAILED')),
  disclosure_version text NOT NULL CHECK (disclosure_version = '2026-10-26.1'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_error text CHECK (last_error IS NULL OR last_error = 'DELETION_STEP_FAILED')
);
--> statement-breakpoint
CREATE TABLE account_deletion_operations (
  request_id text NOT NULL REFERENCES account_deletion_requests(id) ON DELETE RESTRICT,
  category text NOT NULL,
  status text NOT NULL CHECK (status IN ('COMPLETED','WAITING','ACTION_REQUIRED','BLOCKED')),
  reason text NOT NULL,
  evidence_count integer NOT NULL DEFAULT 0 CHECK (evidence_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(request_id, category)
);
--> statement-breakpoint
CREATE TABLE account_deletion_cleanup_links (
  request_id text NOT NULL REFERENCES account_deletion_requests(id) ON DELETE RESTRICT,
  job_id text NOT NULL REFERENCES private_object_cleanup_jobs(id) ON DELETE RESTRICT,
  PRIMARY KEY(request_id, job_id)
);
