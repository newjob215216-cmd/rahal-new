-- Health intelligence remains append-only during ordinary application writes.
-- A transaction-local flag allows the two authoritative permanent motorcycle
-- purge paths to satisfy the product's explicit complete-deletion contract.

CREATE OR REPLACE FUNCTION "reject_health_snapshot_mutation"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_setting('rahal.allow_health_snapshot_purge', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'health snapshots are immutable';
END;
$$;