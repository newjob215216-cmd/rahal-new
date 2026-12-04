-- Phase 15: allow deterministic general-knowledge grounding receipts.
ALTER TABLE "ai_grounding_audits"
  DROP CONSTRAINT IF EXISTS "ai_grounding_audits_status_check";
ALTER TABLE "ai_grounding_audits"
  ADD CONSTRAINT "ai_grounding_audits_status_check"
  CHECK ("knowledge_status" in ('MANUFACTURER_VERIFIED', 'MANUFACTURER_SUPPORTED', 'GENERAL_KNOWLEDGE', 'USER_REPORTED', 'MIXED_EVIDENCE', 'INSUFFICIENT_EVIDENCE'));