-- Accounting bounds only. Preserve legacy rows and active reservations.
ALTER TABLE ai_credit_accounts ADD COLUMN retained_ceiling integer NOT NULL DEFAULT 0;
ALTER TABLE ai_credit_accounts ADD COLUMN cycle_allowance integer NOT NULL DEFAULT 0;
ALTER TABLE ai_credit_accounts ADD CONSTRAINT ai_credit_retained_check CHECK (retained_ceiling >= 0 AND cycle_allowance >= 0);
ALTER TABLE ai_credit_accounts DROP CONSTRAINT ai_credit_accounts_balance_check;
ALTER TABLE ai_credit_accounts ADD CONSTRAINT ai_credit_accounts_balance_check
  CHECK (balance >= 0 AND balance + reserved <= greatest(cap, retained_ceiling));