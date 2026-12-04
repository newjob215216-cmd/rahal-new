ALTER TABLE "maintenance_records" ADD COLUMN "maintenance_rule_id" text;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD COLUMN "maintenance_event_key" text;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD COLUMN "performed_work" text;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD COLUMN "completion_operation_id" text;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD COLUMN "calculation_metadata" jsonb;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_maintenance_rule_id_manufacturer_facts_id_fk" FOREIGN KEY ("maintenance_rule_id") REFERENCES "public"."manufacturer_facts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "maintenance_records_schedule_event_idx" ON "maintenance_records" USING btree ("motorcycle_id","maintenance_event_key");--> statement-breakpoint
CREATE UNIQUE INDEX "maintenance_records_operation_unique" ON "maintenance_records" USING btree ("motorcycle_id","completion_operation_id");