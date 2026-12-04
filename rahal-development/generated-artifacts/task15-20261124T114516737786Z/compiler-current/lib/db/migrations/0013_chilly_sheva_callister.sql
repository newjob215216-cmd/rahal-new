CREATE TABLE "motorcycle_passport_shares" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"ownership_epoch" text NOT NULL,
	"created_by" text NOT NULL,
	"operation_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"profile" text DEFAULT 'PASSPORT_BASIC' NOT NULL,
	"maintenance" boolean DEFAULT true NOT NULL,
	"parts" boolean DEFAULT false NOT NULL,
	"expenses" boolean DEFAULT false NOT NULL,
	"documents" boolean DEFAULT false NOT NULL,
	"damage_incidents" boolean DEFAULT false NOT NULL,
	"health" boolean DEFAULT false NOT NULL,
	"ownership_history" boolean DEFAULT false NOT NULL,
	"photos" boolean DEFAULT false NOT NULL,
	"selected_document_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"selected_photo_paths" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"expires_at" timestamp with time zone,
	"expires_in_days" integer,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "motorcycle_passport_shares_profile_check" CHECK ("motorcycle_passport_shares"."profile" in ('PRIVATE', 'PASSPORT_BASIC', 'PASSPORT_FULL')),
	CONSTRAINT "motorcycle_passport_shares_expires_in_days_check" CHECK ("motorcycle_passport_shares"."expires_in_days" is null or "motorcycle_passport_shares"."expires_in_days" between 1 and 365),
	CONSTRAINT "motorcycle_passport_shares_expiry_check" CHECK ("motorcycle_passport_shares"."expires_at" is null or "motorcycle_passport_shares"."expires_at" > "motorcycle_passport_shares"."created_at")
);
--> statement-breakpoint
ALTER TABLE "motorcycle_passport_shares" ADD CONSTRAINT "motorcycle_passport_shares_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_passport_shares" ADD CONSTRAINT "motorcycle_passport_shares_created_by_rahal_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_passport_shares" ADD CONSTRAINT "motorcycle_passport_shares_ownership_epoch_motorcycle_ownerships_id_fk" FOREIGN KEY ("ownership_epoch") REFERENCES "public"."motorcycle_ownerships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_ownerships_id_motorcycle_unique" ON "motorcycle_ownerships" USING btree ("id","motorcycle_id");--> statement-breakpoint
ALTER TABLE "motorcycle_passport_shares" ADD CONSTRAINT "motorcycle_passport_shares_epoch_motorcycle_fk" FOREIGN KEY ("ownership_epoch","motorcycle_id") REFERENCES "public"."motorcycle_ownerships"("id","motorcycle_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_passport_shares_token_hash_unique" ON "motorcycle_passport_shares" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_passport_shares_operation_unique" ON "motorcycle_passport_shares" USING btree ("created_by","motorcycle_id","operation_id");--> statement-breakpoint
CREATE INDEX "motorcycle_passport_shares_motorcycle_idx" ON "motorcycle_passport_shares" USING btree ("motorcycle_id","created_at");--> statement-breakpoint
CREATE INDEX "motorcycle_passport_shares_epoch_idx" ON "motorcycle_passport_shares" USING btree ("motorcycle_id","ownership_epoch");