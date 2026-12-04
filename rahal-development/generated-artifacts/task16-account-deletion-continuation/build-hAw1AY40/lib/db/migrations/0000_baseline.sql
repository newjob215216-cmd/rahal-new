CREATE TABLE "ai_conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"motorcycle_id" text NOT NULL,
	"motorcycle_context" jsonb NOT NULL,
	"locale" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"conversation_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"confidence" text,
	"sources" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"motorcycle_id" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "motorcycle_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"document_type" text NOT NULL,
	"name" text NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text,
	"is_private" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"category" text NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"mileage" integer,
	"description" text,
	"occurred_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fuel_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"liters" numeric(8, 2) NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"mileage" integer NOT NULL,
	"fuel_type" text NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "garage_slots" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"purchased_at" timestamp with time zone DEFAULT now() NOT NULL,
	"provider_reference" text
);
--> statement-breakpoint
CREATE TABLE "maintenance_records" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"schedule_id" text,
	"completed_mileage" integer NOT NULL,
	"completed_at" timestamp with time zone NOT NULL,
	"provider_name" text,
	"verification" text DEFAULT 'owner_recorded' NOT NULL,
	"parts_used" jsonb,
	"oil_type" text,
	"cost" numeric(10, 2),
	"notes" text,
	"receipt_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maintenance_schedules" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"name" text NOT NULL,
	"mileage_interval" integer,
	"time_interval_days" integer,
	"last_completed_mileage" integer,
	"last_completed_at" timestamp with time zone,
	"next_mileage" integer,
	"next_at" timestamp with time zone,
	"source_id" text,
	"reminder_thresholds" jsonb DEFAULT '[500,250,125,50]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "motorcycle_sources" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"source_type" text NOT NULL,
	"title" text NOT NULL,
	"url" text,
	"document_url" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "motorcycles" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"manufacturer" text NOT NULL,
	"model" text NOT NULL,
	"model_year" integer NOT NULL,
	"engine_size" text,
	"current_mileage" numeric(10, 1) DEFAULT '0' NOT NULL,
	"nickname" text,
	"vin" text,
	"image_url" text,
	"status" text DEFAULT 'ready' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parts" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"name" text NOT NULL,
	"brand" text,
	"part_number" text,
	"installed_at" timestamp with time zone,
	"installed_mileage" integer,
	"price" numeric(10, 2),
	"photo_url" text,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "rides" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"distance_km" numeric(10, 1),
	"duration_seconds" integer,
	"average_speed_kmh" numeric(6, 1),
	"max_speed_kmh" numeric(6, 1),
	"route" jsonb,
	"start_location" jsonb,
	"end_location" jsonb,
	"sync_status" text DEFAULT 'synced' NOT NULL,
	"client_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan" text DEFAULT 'free' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"provider_reference" text,
	"expires_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "private_upload_claims" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"motorcycle_id" text NOT NULL,
	"object_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "private_upload_claims_object_path_unique" UNIQUE("object_path")
);
--> statement-breakpoint
CREATE TABLE "rahal_users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"preferred_locale" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rahal_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_conversation_id_ai_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_conversations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_rahal_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_documents" ADD CONSTRAINT "motorcycle_documents_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_logs" ADD CONSTRAINT "fuel_logs_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "garage_slots" ADD CONSTRAINT "garage_slots_user_id_rahal_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_schedule_id_maintenance_schedules_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."maintenance_schedules"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_schedules" ADD CONSTRAINT "maintenance_schedules_source_id_motorcycle_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."motorcycle_sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_sources" ADD CONSTRAINT "motorcycle_sources_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycles" ADD CONSTRAINT "motorcycles_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parts" ADD CONSTRAINT "parts_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rides" ADD CONSTRAINT "rides_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_rahal_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_upload_claims" ADD CONSTRAINT "private_upload_claims_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_upload_claims" ADD CONSTRAINT "private_upload_claims_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "documents_motorcycle_idx" ON "motorcycle_documents" USING btree ("motorcycle_id");--> statement-breakpoint
CREATE INDEX "expenses_motorcycle_idx" ON "expenses" USING btree ("motorcycle_id");--> statement-breakpoint
CREATE INDEX "fuel_logs_motorcycle_idx" ON "fuel_logs" USING btree ("motorcycle_id");--> statement-breakpoint
CREATE INDEX "maintenance_records_motorcycle_idx" ON "maintenance_records" USING btree ("motorcycle_id");--> statement-breakpoint
CREATE INDEX "maintenance_schedules_motorcycle_idx" ON "maintenance_schedules" USING btree ("motorcycle_id");--> statement-breakpoint
CREATE INDEX "motorcycles_owner_idx" ON "motorcycles" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "parts_motorcycle_idx" ON "parts" USING btree ("motorcycle_id");--> statement-breakpoint
CREATE INDEX "rides_motorcycle_started_idx" ON "rides" USING btree ("motorcycle_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "rides_motorcycle_client_request_unique" ON "rides" USING btree ("motorcycle_id","client_request_id");--> statement-breakpoint
CREATE INDEX "upload_claim_owner_motorcycle_idx" ON "private_upload_claims" USING btree ("owner_id","motorcycle_id");