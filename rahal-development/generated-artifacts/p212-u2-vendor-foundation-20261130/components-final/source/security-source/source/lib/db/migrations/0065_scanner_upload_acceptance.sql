-- Existing/legacy signed tickets are deliberately NOT upgraded to scanner authority.
ALTER TABLE private_upload_claims ADD COLUMN purpose text NOT NULL DEFAULT 'generic_private_upload';
ALTER TABLE private_upload_claims ADD CONSTRAINT upload_claim_purpose_check
  CHECK (purpose IN ('generic_private_upload', 'smart_scanner_external_ai_processing'));
