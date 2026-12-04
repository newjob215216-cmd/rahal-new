ALTER TABLE "motorcycle_passport_shares"
  ADD COLUMN "public_share_id" text;
--> statement-breakpoint
ALTER TABLE "motorcycle_passport_shares"
  ALTER COLUMN "public_share_id" SET DEFAULT ('RPS-' || substr(md5(random()::text || clock_timestamp()::text), 1, 20));
--> statement-breakpoint
UPDATE "motorcycle_passport_shares"
SET "public_share_id" = 'RPS-' || substr(md5("id" || ':' || "token_hash"), 1, 20)
WHERE "public_share_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "motorcycle_passport_shares"
  ALTER COLUMN "public_share_id" SET NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "motorcycle_passport_shares_public_share_id_unique"
  ON "motorcycle_passport_shares" USING btree ("public_share_id");
--> statement-breakpoint
CREATE FUNCTION prevent_passport_public_share_id_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.public_share_id IS DISTINCT FROM NEW.public_share_id THEN
    RAISE EXCEPTION 'Passport public share identifiers are immutable';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "motorcycle_passport_shares_public_share_id_immutable"
BEFORE UPDATE OF "public_share_id" ON "motorcycle_passport_shares"
FOR EACH ROW EXECUTE FUNCTION prevent_passport_public_share_id_change();