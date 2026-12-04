-- Phase 2.3: every image upload uses the same five-credit price.
INSERT INTO "ai_credit_costs" ("operation", "cost", "enabled")
  VALUES
    ('IMAGE_ANALYSIS', 5, true),
    ('RECEIPT_OCR', 5, true),
    ('DASHBOARD_IMAGE', 5, true)
  ON CONFLICT ("operation") DO UPDATE
    SET "cost" = 5, "enabled" = true;