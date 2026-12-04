-- Vision chat history stores only a localized text marker and prompt.
-- Private object paths and local URIs are never persisted in ai_messages.
ALTER TABLE "ai_messages"
  DROP COLUMN IF EXISTS "attachment_path",
  DROP COLUMN IF EXISTS "attachment_mime_type";