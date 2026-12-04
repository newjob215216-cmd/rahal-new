ALTER TABLE "motorcycles" ADD COLUMN "rahal_motorcycle_id" text;--> statement-breakpoint
UPDATE "motorcycles"
SET "rahal_motorcycle_id" = 'RAHAL-MC-' || upper(replace(gen_random_uuid()::text, '-', ''))
WHERE "rahal_motorcycle_id" IS NULL;--> statement-breakpoint
ALTER TABLE "motorcycles" ALTER COLUMN "rahal_motorcycle_id" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycles_rahal_motorcycle_id_unique" ON "motorcycles" USING btree ("rahal_motorcycle_id");--> statement-breakpoint
ALTER TABLE "motorcycles" ADD CONSTRAINT "motorcycles_rahal_motorcycle_id_format_check" CHECK ("motorcycles"."rahal_motorcycle_id" ~ '^RAHAL-MC-[A-F0-9]{32}$');