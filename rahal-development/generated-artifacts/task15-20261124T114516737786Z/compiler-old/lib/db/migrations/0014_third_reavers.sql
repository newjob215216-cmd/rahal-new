CREATE TABLE "motorcycle_sale_listing_operations" (
	"id" text PRIMARY KEY NOT NULL,
	"listing_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"operation_id" text NOT NULL,
	"operation_type" text NOT NULL,
	"request_hash" text NOT NULL,
	"response" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "motorcycle_sale_listing_operations_type_check" CHECK ("motorcycle_sale_listing_operations"."operation_type" in ('CREATE', 'UPDATE', 'ACTIVATE', 'ARCHIVE', 'SOLD', 'PRIVACY'))
);
--> statement-breakpoint
CREATE TABLE "motorcycle_sale_listings" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"ownership_epoch" text NOT NULL,
	"created_by" text NOT NULL,
	"create_operation_id" text NOT NULL,
	"public_credential_hash" text NOT NULL,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"seller_description" text,
	"seller_display_name" text,
	"show_seller_name" boolean DEFAULT false NOT NULL,
	"contact_enabled" boolean DEFAULT false NOT NULL,
	"contact_method" text DEFAULT 'NONE' NOT NULL,
	"contact_value" text,
	"contact_consent" boolean DEFAULT false NOT NULL,
	"maintenance" boolean DEFAULT false NOT NULL,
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
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "motorcycle_sale_listings_status_check" CHECK ("motorcycle_sale_listings"."status" in ('DRAFT', 'ACTIVE', 'SOLD', 'ARCHIVED')),
	CONSTRAINT "motorcycle_sale_listings_contact_method_check" CHECK ("motorcycle_sale_listings"."contact_method" in ('NONE', 'FORM', 'EMAIL', 'PHONE')),
	CONSTRAINT "motorcycle_sale_listings_contact_consent_check" CHECK ("motorcycle_sale_listings"."contact_consent" = true or ("motorcycle_sale_listings"."contact_enabled" = false and "motorcycle_sale_listings"."contact_method" = 'NONE')),
	CONSTRAINT "motorcycle_sale_listings_expiry_check" CHECK ("motorcycle_sale_listings"."expires_at" is null or "motorcycle_sale_listings"."expires_at" > "motorcycle_sale_listings"."created_at")
);
--> statement-breakpoint
ALTER TABLE "motorcycle_sale_listing_operations" ADD CONSTRAINT "motorcycle_sale_listing_operations_listing_id_motorcycle_sale_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."motorcycle_sale_listings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_sale_listing_operations" ADD CONSTRAINT "motorcycle_sale_listing_operations_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_sale_listings" ADD CONSTRAINT "motorcycle_sale_listings_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_sale_listings" ADD CONSTRAINT "motorcycle_sale_listings_ownership_epoch_motorcycle_ownerships_id_fk" FOREIGN KEY ("ownership_epoch") REFERENCES "public"."motorcycle_ownerships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_sale_listings" ADD CONSTRAINT "motorcycle_sale_listings_created_by_rahal_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_sale_listings" ADD CONSTRAINT "motorcycle_sale_listings_epoch_motorcycle_fk" FOREIGN KEY ("ownership_epoch","motorcycle_id") REFERENCES "public"."motorcycle_ownerships"("id","motorcycle_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_sale_listing_operations_owner_operation_unique" ON "motorcycle_sale_listing_operations" USING btree ("owner_id","operation_id");--> statement-breakpoint
CREATE INDEX "motorcycle_sale_listing_operations_listing_idx" ON "motorcycle_sale_listing_operations" USING btree ("listing_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_sale_listings_public_credential_unique" ON "motorcycle_sale_listings" USING btree ("public_credential_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_sale_listings_create_operation_unique" ON "motorcycle_sale_listings" USING btree ("created_by","motorcycle_id","create_operation_id");--> statement-breakpoint
CREATE INDEX "motorcycle_sale_listings_motorcycle_idx" ON "motorcycle_sale_listings" USING btree ("motorcycle_id","created_at");--> statement-breakpoint
CREATE INDEX "motorcycle_sale_listings_epoch_idx" ON "motorcycle_sale_listings" USING btree ("motorcycle_id","ownership_epoch");