CREATE TABLE "motorcycle_ownerships" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"status" text DEFAULT 'CURRENT' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "motorcycle_ownerships_status_check" CHECK ("motorcycle_ownerships"."status" in ('CURRENT', 'HISTORICAL')),
	CONSTRAINT "motorcycle_ownerships_dates_check" CHECK ("motorcycle_ownerships"."ended_at" is null or "motorcycle_ownerships"."ended_at" >= "motorcycle_ownerships"."started_at")
);
--> statement-breakpoint
CREATE TABLE "motorcycle_transfer_credentials" (
	"id" text PRIMARY KEY NOT NULL,
	"motorcycle_id" text NOT NULL,
	"issuing_owner_id" text NOT NULL,
	"credential_hash" text NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "motorcycle_transfer_credentials_status_check" CHECK ("motorcycle_transfer_credentials"."status" in ('ACTIVE', 'USED', 'REVOKED', 'EXPIRED')),
	CONSTRAINT "motorcycle_transfer_credentials_dates_check" CHECK ("motorcycle_transfer_credentials"."expires_at" > "motorcycle_transfer_credentials"."created_at")
);
--> statement-breakpoint
ALTER TABLE "motorcycle_ownerships" ADD CONSTRAINT "motorcycle_ownerships_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_ownerships" ADD CONSTRAINT "motorcycle_ownerships_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_transfer_credentials" ADD CONSTRAINT "motorcycle_transfer_credentials_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "motorcycle_transfer_credentials" ADD CONSTRAINT "motorcycle_transfer_credentials_issuing_owner_id_rahal_users_id_fk" FOREIGN KEY ("issuing_owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_ownerships_one_current_unique" ON "motorcycle_ownerships" USING btree ("motorcycle_id") WHERE "motorcycle_ownerships"."status" = 'CURRENT';--> statement-breakpoint
CREATE INDEX "motorcycle_ownerships_owner_idx" ON "motorcycle_ownerships" USING btree ("owner_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_transfer_credentials_hash_unique" ON "motorcycle_transfer_credentials" USING btree ("credential_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_transfer_credentials_one_active_unique" ON "motorcycle_transfer_credentials" USING btree ("motorcycle_id") WHERE "motorcycle_transfer_credentials"."status" = 'ACTIVE';--> statement-breakpoint
CREATE INDEX "motorcycle_transfer_credentials_motorcycle_idx" ON "motorcycle_transfer_credentials" USING btree ("motorcycle_id","status");
--> statement-breakpoint
INSERT INTO "motorcycle_ownerships" ("id", "motorcycle_id", "owner_id", "status", "started_at", "created_at", "updated_at")
SELECT
  'phase4-existing-' || m."id",
  m."id",
  m."owner_id",
  'CURRENT',
  m."created_at",
  m."created_at",
  m."updated_at"
FROM "motorcycles" m
WHERE m."deleted_at" IS NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "motorcycle_ownerships" o
    WHERE o."motorcycle_id" = m."id" AND o."status" = 'CURRENT'
  );
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "motorcycle_ownerships"
  ADD CONSTRAINT "motorcycle_ownerships_no_overlapping_periods"
  EXCLUDE USING gist (
    "motorcycle_id" WITH =,
    tstzrange("started_at", COALESCE("ended_at", 'infinity'::timestamptz), '[)') WITH &&
  );