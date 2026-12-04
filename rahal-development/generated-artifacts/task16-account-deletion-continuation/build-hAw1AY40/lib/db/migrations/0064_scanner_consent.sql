-- Additive, scanner-only decision history. This is not a privacy review ledger.
CREATE TABLE scanner_consent_decisions (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL REFERENCES rahal_users(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose = 'smart_scanner_external_ai_processing'),
  version text NOT NULL CHECK (length(version) BETWEEN 1 AND 64),
  state text NOT NULL CHECK (state IN ('GRANTED', 'DENIED', 'WITHDRAWN')),
  decided_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX scanner_consent_decisions_latest_idx ON scanner_consent_decisions(user_id, id);
