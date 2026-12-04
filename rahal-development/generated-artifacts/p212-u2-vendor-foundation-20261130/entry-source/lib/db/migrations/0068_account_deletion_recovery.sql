-- Keep historical cleanup and its receipts intact. Older requests have no
-- provable recovery window: a NULL attempt_id identifies them for review.
ALTER TABLE account_deletion_requests
  ADD COLUMN attempt_id text UNIQUE,
  ADD COLUMN lifecycle_disclosure_version text,
  ADD COLUMN lifecycle_state text NOT NULL DEFAULT 'DELETION_REQUESTED',
  ADD COLUMN recovery_until timestamptz,
  ADD COLUMN sessions_revoked_at timestamptz,
  ADD COLUMN next_lifecycle_run_at timestamptz,
  ADD COLUMN lifecycle_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN lifecycle_claim text,
  ADD COLUMN lifecycle_lease_until timestamptz,
  ADD CONSTRAINT account_deletion_request_lifecycle_check CHECK (
    lifecycle_state IN ('ACTIVE','DELETION_REQUESTED','DELETION_PENDING','DELETED')
    AND lifecycle_attempts BETWEEN 0 AND 5
    AND ((lifecycle_claim IS NULL) = (lifecycle_lease_until IS NULL))
    AND ((attempt_id IS NULL) = (lifecycle_disclosure_version IS NULL))
    AND (attempt_id IS NULL OR recovery_until IS NOT NULL)
    AND (lifecycle_state NOT IN ('DELETION_PENDING','DELETED') OR
      (attempt_id IS NOT NULL AND sessions_revoked_at IS NOT NULL))
  );
--> statement-breakpoint
CREATE INDEX account_deletion_due_idx ON account_deletion_requests(next_lifecycle_run_at, id)
  WHERE next_lifecycle_run_at IS NOT NULL AND lifecycle_state IN ('DELETION_REQUESTED','DELETION_PENDING');
--> statement-breakpoint
-- No profile, provider/session identifier, object path or deletion reason
-- supplied by a user belongs in this audit trail.
CREATE TABLE account_deletion_transitions (
  attempt_id text NOT NULL,
  event text NOT NULL CHECK (event IN ('REQUESTED','SESSIONS_REVOKED','CANCELED','CLEANUP_DEFERRED','DELETED')),
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(attempt_id, event)
);
--> statement-breakpoint
-- Operational metadata only; no user IDs, credentials, provider response
-- bodies, object paths, or backup contents. Providers with an unresolved
-- scope/deadline are recorded explicitly, not passed off as verified.
CREATE TABLE account_deletion_external_obligations (
  attempt_id text NOT NULL REFERENCES account_deletion_requests(attempt_id) ON DELETE RESTRICT,
  provider text NOT NULL CHECK (provider IN ('CLERK','OTHER_PROCESSORS','DATABASE_BACKUPS')),
  operation text NOT NULL CHECK (operation IN ('DELETE_OR_RETURN','BACKUP_EXPIRATION')),
  status text NOT NULL CHECK (status IN ('BLOCKED','REQUESTED','VERIFIED')),
  blocked_reason text,
  requested_at timestamptz,
  retention_deadline timestamptz,
  verified_at timestamptz,
  evidence_sha256 text CHECK (evidence_sha256 ~ '^[0-9a-f]{64}$'),
  CHECK (status <> 'REQUESTED' OR requested_at IS NOT NULL),
  CHECK (status <> 'VERIFIED' OR (
    requested_at IS NOT NULL AND verified_at IS NOT NULL AND evidence_sha256 IS NOT NULL
    AND (operation <> 'BACKUP_EXPIRATION' OR
      (retention_deadline IS NOT NULL AND verified_at >= retention_deadline))
  )),
  PRIMARY KEY(attempt_id, provider)
);
