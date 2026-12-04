-- Task 53: general AI mode plus Silver/Gold presentation caps and rolling credit cycles.
ALTER TABLE "ai_conversations" ALTER COLUMN "motorcycle_id" DROP NOT NULL;
--> statement-breakpoint
DELETE FROM "ai_conversations" AS "conversation"
  WHERE "conversation"."motorcycle_id" IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM "motorcycles"
      WHERE "motorcycles"."id" = "conversation"."motorcycle_id"
    );
--> statement-breakpoint
ALTER TABLE "ai_conversations"
  DROP CONSTRAINT IF EXISTS "ai_conversations_motorcycle_id_motorcycles_id_fk";
--> statement-breakpoint
ALTER TABLE "ai_conversations"
  ADD CONSTRAINT "ai_conversations_motorcycle_id_motorcycles_id_fk"
  FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id")
  ON DELETE CASCADE ON UPDATE NO ACTION;
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  ADD COLUMN IF NOT EXISTS "cap" integer NOT NULL DEFAULT 40;
--> statement-breakpoint
UPDATE "ai_credit_accounts"
  SET "cap" = CASE WHEN "plan" = 'PLUS' THEN 140 ELSE 40 END;
--> statement-breakpoint
UPDATE "ai_credit_accounts"
  SET "balance" = LEAST("balance", GREATEST(0, "cap" - "reserved"));
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  DROP CONSTRAINT IF EXISTS "ai_credit_accounts_allowance_check";
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_allowance_check" CHECK ("allowance" IN (30, 100));
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_cap_check" CHECK ("cap" IN (40, 140));
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_plan_cap_check"
  CHECK (("plan" = 'FREE' AND "cap" = 40) OR ("plan" = 'PLUS' AND "cap" = 140));
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  DROP CONSTRAINT IF EXISTS "ai_credit_accounts_balance_check";
--> statement-breakpoint
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_balance_check"
  CHECK ("balance" >= 0 AND "balance" + "reserved" <= "cap");