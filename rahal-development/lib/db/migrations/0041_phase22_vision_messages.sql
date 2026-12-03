-- Phase 2.2: conversational vision exchanges use the canonical chat history.
-- Image bytes and private object references remain outside ai_messages.
ALTER TABLE "ai_messages"
  ADD COLUMN IF NOT EXISTS "attachment_path" text,
  ADD COLUMN IF NOT EXISTS "attachment_mime_type" text;