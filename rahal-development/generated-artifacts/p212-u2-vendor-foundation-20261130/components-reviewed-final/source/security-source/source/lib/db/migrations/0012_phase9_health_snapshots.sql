CREATE TABLE "health_snapshots" (
  "id" text PRIMARY KEY NOT NULL,
  "motorcycle_id" text NOT NULL REFERENCES "motorcycles"("id"),
  "ownership_epoch" text NOT NULL,
  "ownership_started_at" timestamp with time zone NOT NULL,
  "calculation_version" text NOT NULL,
  "input_fingerprint" text NOT NULL,
  "calculated_at" timestamp with time zone NOT NULL,
  "overall_score" integer,
  "overall_status" text NOT NULL,
  "evidence_coverage" integer NOT NULL,
  "confidence" integer NOT NULL,
  "warnings" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "positive_factors" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "negative_factors" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "missing_evidence" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "source_references" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "health_snapshots_score_check" CHECK ("overall_score" IS NULL OR "overall_score" BETWEEN 0 AND 100),
  CONSTRAINT "health_snapshots_coverage_check" CHECK ("evidence_coverage" BETWEEN 0 AND 100),
  CONSTRAINT "health_snapshots_confidence_check" CHECK ("confidence" BETWEEN 0 AND 100)
);--> statement-breakpoint
CREATE UNIQUE INDEX "health_snapshots_input_unique" ON "health_snapshots" USING btree ("motorcycle_id","calculation_version","input_fingerprint");--> statement-breakpoint
CREATE INDEX "health_snapshots_motorcycle_calculated_idx" ON "health_snapshots" USING btree ("motorcycle_id","calculated_at");--> statement-breakpoint
CREATE TABLE "health_category_results" (
  "id" text PRIMARY KEY NOT NULL,
  "snapshot_id" text NOT NULL REFERENCES "health_snapshots"("id"),
  "category_id" text NOT NULL,
  "score" integer,
  "status" text NOT NULL,
  "confidence" integer NOT NULL,
  "evidence_coverage" integer NOT NULL,
  "positive_factors" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "negative_factors" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "warnings" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "missing_evidence" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "evidence_count" integer NOT NULL DEFAULT 0,
  CONSTRAINT "health_category_score_check" CHECK ("score" IS NULL OR "score" BETWEEN 0 AND 100),
  CONSTRAINT "health_category_coverage_check" CHECK ("evidence_coverage" BETWEEN 0 AND 100),
  CONSTRAINT "health_category_confidence_check" CHECK ("confidence" BETWEEN 0 AND 100)
);--> statement-breakpoint
CREATE UNIQUE INDEX "health_category_snapshot_category_unique" ON "health_category_results" USING btree ("snapshot_id","category_id");--> statement-breakpoint
CREATE INDEX "health_category_snapshot_idx" ON "health_category_results" USING btree ("snapshot_id");--> statement-breakpoint
CREATE FUNCTION "reject_health_snapshot_mutation"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'health snapshots are immutable'; END;
$$;--> statement-breakpoint
CREATE TRIGGER "health_snapshots_immutable" BEFORE UPDATE OR DELETE ON "health_snapshots" FOR EACH ROW EXECUTE FUNCTION "reject_health_snapshot_mutation"();--> statement-breakpoint
CREATE TRIGGER "health_category_results_immutable" BEFORE UPDATE OR DELETE ON "health_category_results" FOR EACH ROW EXECUTE FUNCTION "reject_health_snapshot_mutation"();