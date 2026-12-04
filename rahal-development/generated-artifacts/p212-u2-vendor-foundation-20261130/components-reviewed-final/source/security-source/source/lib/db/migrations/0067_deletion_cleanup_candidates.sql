-- Cleanup accounting only, not a personal-data classification/retention ledger.
-- A missing claim must not erase an unresolved candidate from the request.
CREATE TABLE account_deletion_cleanup_candidates (
  request_id text NOT NULL REFERENCES account_deletion_requests(id) ON DELETE RESTRICT,
  object_path text NOT NULL,
  PRIMARY KEY(request_id, object_path)
);
--> statement-breakpoint
INSERT INTO account_deletion_cleanup_candidates(request_id, object_path)
SELECT l.request_id,j.object_path FROM account_deletion_cleanup_links l
JOIN private_object_cleanup_jobs j ON j.id=l.job_id
ON CONFLICT DO NOTHING;
