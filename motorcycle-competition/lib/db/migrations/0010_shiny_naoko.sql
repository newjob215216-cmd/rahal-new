CREATE TABLE "motorcycle_history_events" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"event_type" text NOT NULL,
	"event_at" timestamp with time zone,
	"mileage" integer,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"severity" text,
	"category" text,
	"attachment_object_paths" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"provenance" text DEFAULT 'OWNER_REPORTED' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"operation_id" text NOT NULL,
	"operation_hash" text NOT NULL,
	"correction_of" text,
	"tombstone" boolean DEFAULT false NOT NULL,
	"correction_reason" text,
	"visibility" text DEFAULT 'OWNER_VISIBLE' NOT NULL,
	CONSTRAINT "motorcycle_history_events_type_check" CHECK ("motorcycle_history_events"."event_type" in ('DAMAGE', 'INCIDENT', 'NOTE')),
	CONSTRAINT "motorcycle_history_events_provenance_check" CHECK ("motorcycle_history_events"."provenance" in ('OWNER_REPORTED', 'WORKSHOP_VERIFIED', 'DOCUMENT_VERIFIED', 'SYSTEM_GENERATED', 'MIXED_EVIDENCE', 'UNKNOWN')),
	CONSTRAINT "motorcycle_history_events_mileage_check" CHECK ("motorcycle_history_events"."mileage" is null or "motorcycle_history_events"."mileage" >= 0),
	CONSTRAINT "motorcycle_history_events_visibility_check" CHECK ("motorcycle_history_events"."visibility" in ('PRIVATE', 'OWNER_VISIBLE')),
	CONSTRAINT "motorcycle_history_events_correction_check" CHECK ("motorcycle_history_events"."correction_of" is null or "motorcycle_history_events"."correction_of" <> "motorcycle_history_events"."id")
);
--> statement-breakpoint
ALTER TABLE "motorcycle_history_events" ADD CONSTRAINT "motorcycle_history_events_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_history_events" ADD CONSTRAINT "motorcycle_history_events_created_by_rahal_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_history_events_operation_unique" ON "motorcycle_history_events" USING btree ("motorcycle_id","operation_id");--> statement-breakpoint
CREATE INDEX "motorcycle_history_events_timeline_idx" ON "motorcycle_history_events" USING btree ("motorcycle_id","event_at","mileage","created_at","id");--> statement-breakpoint
CREATE INDEX "motorcycle_history_events_correction_idx" ON "motorcycle_history_events" USING btree ("correction_of");