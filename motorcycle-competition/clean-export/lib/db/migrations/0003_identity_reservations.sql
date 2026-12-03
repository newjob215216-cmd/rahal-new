CREATE TABLE "motorcycle_identity_reservations" (
	"rahal_motorcycle_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "motorcycle_identity_reservations_format_check" CHECK ("motorcycle_identity_reservations"."rahal_motorcycle_id" ~ '^RAHAL-MC-[A-F0-9]{32}$')
);
--> statement-breakpoint
INSERT INTO "motorcycle_identity_reservations" ("rahal_motorcycle_id")
SELECT "rahal_motorcycle_id" FROM "motorcycles"
ON CONFLICT ("rahal_motorcycle_id") DO NOTHING;
--> statement-breakpoint
CREATE TABLE "motorcycle_legacy_id_mappings" (
	"owner_id" text NOT NULL,
	"legacy_id" text NOT NULL,
	"motorcycle_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "motorcycle_legacy_id_mappings" ADD CONSTRAINT "motorcycle_legacy_id_mappings_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_legacy_id_mappings" ADD CONSTRAINT "motorcycle_legacy_id_mappings_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_legacy_id_mappings_owner_legacy_unique" ON "motorcycle_legacy_id_mappings" USING btree ("owner_id","legacy_id");--> statement-breakpoint
CREATE INDEX "motorcycle_legacy_id_mappings_motorcycle_idx" ON "motorcycle_legacy_id_mappings" USING btree ("motorcycle_id");