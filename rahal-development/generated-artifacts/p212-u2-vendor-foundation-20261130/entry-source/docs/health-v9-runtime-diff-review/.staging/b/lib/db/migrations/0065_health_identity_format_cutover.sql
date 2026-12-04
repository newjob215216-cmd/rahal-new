-- REVIEW ONLY. Separate operator-controlled cutover, NOT the additive batch.
-- Requires evidenced exclusion/drain of ALL old binaries and a compatible
-- rollback binary. Shared postgres credentials and a custom flag are NOT proof.
-- Operator must provide the separately qualified lock/statement budget.
-- No CONCURRENTLY: the approved cutover is one transactional unit.
CREATE UNIQUE INDEX health_snapshots_legacy_input_unique
  ON public.health_snapshots (motorcycle_id,calculation_version,input_fingerprint)
  WHERE identity_format = 'LEGACY';
CREATE UNIQUE INDEX health_snapshots_canonical_input_unique
  ON public.health_snapshots
    (motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint)
  WHERE identity_format = 'health-v9-option-b-1';
DROP INDEX public.health_snapshots_input_unique;
ALTER TABLE public.health_snapshots ALTER COLUMN identity_format DROP DEFAULT;
