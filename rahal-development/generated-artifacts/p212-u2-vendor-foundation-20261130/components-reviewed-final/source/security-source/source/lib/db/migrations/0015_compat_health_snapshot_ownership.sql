-- Compatibility repair for development databases that created Phase 9 health
-- snapshots before ownership provenance columns were introduced. This is
-- intentionally additive and remains safe when the columns already exist.
ALTER TABLE "health_snapshots"
  ADD COLUMN IF NOT EXISTS "ownership_epoch" text,
  ADD COLUMN IF NOT EXISTS "ownership_started_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "health_snapshots" DISABLE TRIGGER "health_snapshots_immutable";
--> statement-breakpoint
DO $migration$
DECLARE
  unmapped_count bigint;
BEGIN
  -- Prefer the ownership interval that covered the health calculation. If a
  -- legacy calculation predates/does not fall into an interval, use the
  -- motorcycle's current epoch as the explicit compatibility fallback.
  WITH mapped AS (
    SELECT
      h.id AS snapshot_id,
      (
        SELECT candidate.id
        FROM (
          SELECT o.id, o.started_at, 1 AS precedence
          FROM "motorcycle_ownerships" AS o
          WHERE o.motorcycle_id = h.motorcycle_id
            AND h.calculated_at >= o.started_at
            AND (o.ended_at IS NULL OR h.calculated_at < o.ended_at)
          UNION ALL
          SELECT o.id, o.started_at, 2 AS precedence
          FROM "motorcycle_ownerships" AS o
          WHERE o.motorcycle_id = h.motorcycle_id
            AND o.status = 'CURRENT'
        ) AS candidate
        ORDER BY candidate.precedence, candidate.started_at DESC, candidate.id DESC
        LIMIT 1
      ) AS ownership_epoch,
      (
        SELECT candidate.started_at
        FROM (
          SELECT o.id, o.started_at, 1 AS precedence
          FROM "motorcycle_ownerships" AS o
          WHERE o.motorcycle_id = h.motorcycle_id
            AND h.calculated_at >= o.started_at
            AND (o.ended_at IS NULL OR h.calculated_at < o.ended_at)
          UNION ALL
          SELECT o.id, o.started_at, 2 AS precedence
          FROM "motorcycle_ownerships" AS o
          WHERE o.motorcycle_id = h.motorcycle_id
            AND o.status = 'CURRENT'
        ) AS candidate
        ORDER BY candidate.precedence, candidate.started_at DESC, candidate.id DESC
        LIMIT 1
      ) AS ownership_started_at
    FROM "health_snapshots" AS h
    WHERE h."ownership_epoch" IS NULL OR h."ownership_started_at" IS NULL
  )
  UPDATE "health_snapshots" AS h
  SET
    "ownership_epoch" = mapped.ownership_epoch,
    "ownership_started_at" = mapped.ownership_started_at
  FROM mapped
  WHERE h.id = mapped.snapshot_id;

  SELECT count(*) INTO unmapped_count
  FROM "health_snapshots"
  WHERE "ownership_epoch" IS NULL OR "ownership_started_at" IS NULL;

  IF unmapped_count > 0 THEN
    RAISE EXCEPTION
      '0015 health snapshot ownership backfill failed: % row(s) could not be mapped',
      unmapped_count;
  END IF;
END
$migration$;
--> statement-breakpoint
ALTER TABLE "health_snapshots" ENABLE TRIGGER "health_snapshots_immutable";
--> statement-breakpoint
ALTER TABLE "health_snapshots"
  ALTER COLUMN "ownership_epoch" SET NOT NULL,
  ALTER COLUMN "ownership_started_at" SET NOT NULL;