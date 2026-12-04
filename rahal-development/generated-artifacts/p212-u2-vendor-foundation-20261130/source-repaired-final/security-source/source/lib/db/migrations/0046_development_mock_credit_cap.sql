ALTER TABLE "ai_credit_accounts"
  DROP CONSTRAINT IF EXISTS "ai_credit_accounts_allowance_check";
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_allowance_check"
  CHECK ("allowance" IN (30, 130) OR ("user_id" = 'dev_local_tester' AND "allowance" = 500));

ALTER TABLE "ai_credit_accounts"
  DROP CONSTRAINT IF EXISTS "ai_credit_accounts_cap_check";
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_cap_check"
  CHECK ("cap" IN (40, 140) OR ("user_id" = 'dev_local_tester' AND "cap" = 500));

ALTER TABLE "ai_credit_accounts"
  DROP CONSTRAINT IF EXISTS "ai_credit_accounts_plan_cap_check";
ALTER TABLE "ai_credit_accounts"
  ADD CONSTRAINT "ai_credit_accounts_plan_cap_check"
  CHECK (
    ("plan" = 'FREE' AND "cap" = 40)
    OR ("plan" = 'PLUS' AND "cap" = 140)
    OR ("user_id" = 'dev_local_tester' AND "plan" = 'FREE' AND "cap" = 500)
  );