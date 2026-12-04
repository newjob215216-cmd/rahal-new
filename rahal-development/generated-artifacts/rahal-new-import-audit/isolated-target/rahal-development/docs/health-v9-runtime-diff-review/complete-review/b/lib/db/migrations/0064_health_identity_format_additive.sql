-- REVIEW ONLY. Additive LEGACY-only phase; do not activate canonical writers.
-- Operator must bound migration lock waits using separately qualified policy.
-- No UPDATE, backfill, fingerprint rewrite or immutable-trigger change.
ALTER TABLE public.health_snapshots
  ADD COLUMN identity_format text NOT NULL DEFAULT 'LEGACY';
ALTER TABLE public.health_snapshots
  ADD CONSTRAINT health_snapshots_identity_format_check
    CHECK (identity_format IN ('LEGACY','health-v9-option-b-1')),
  ADD CONSTRAINT health_snapshots_canonical_identity_check
    CHECK (identity_format <> 'health-v9-option-b-1'
      OR (calculation_version = '9.0.0' AND input_fingerprint ~ '^[0-9a-f]{64}$'));
