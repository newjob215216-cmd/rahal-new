-- Phase 18: database-provisioned platform administrators and immutable access audit.
CREATE TABLE IF NOT EXISTS "admin_principals" (
  "user_id" text PRIMARY KEY REFERENCES "rahal_users"("id") ON DELETE CASCADE,
  "role" text DEFAULT 'ADMIN' NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_authenticated_at" timestamp with time zone,
  CONSTRAINT "admin_principals_role_check" CHECK ("role" = 'ADMIN')
);

CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
  "id" text PRIMARY KEY,
  "admin_user_id" text NOT NULL REFERENCES "rahal_users"("id") ON DELETE RESTRICT,
  "action" text NOT NULL,
  "target_type" text,
  "target_id" text,
  "outcome" text DEFAULT 'SUCCESS' NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "admin_audit_logs_action_length_check" CHECK (length("action") between 1 and 80),
  CONSTRAINT "admin_audit_logs_target_type_length_check" CHECK ("target_type" IS NULL OR length("target_type") <= 80),
  CONSTRAINT "admin_audit_logs_target_id_length_check" CHECK ("target_id" IS NULL OR length("target_id") <= 200),
  CONSTRAINT "admin_audit_logs_outcome_check" CHECK ("outcome" IN ('SUCCESS', 'FAILURE', 'DENIED')),
  CONSTRAINT "admin_audit_logs_metadata_object_check" CHECK (jsonb_typeof("metadata") = 'object'),
  CONSTRAINT "admin_audit_logs_metadata_size_check" CHECK (octet_length("metadata"::text) <= 4096)
);
CREATE INDEX IF NOT EXISTS "admin_audit_logs_created_idx"
  ON "admin_audit_logs" ("created_at", "id");
CREATE INDEX IF NOT EXISTS "admin_audit_logs_action_idx"
  ON "admin_audit_logs" ("action", "created_at");

CREATE OR REPLACE FUNCTION prevent_admin_audit_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'admin audit logs are append-only';
END
$$;
DROP TRIGGER IF EXISTS admin_audit_logs_immutable ON "admin_audit_logs";
CREATE TRIGGER admin_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON "admin_audit_logs"
  FOR EACH ROW EXECUTE FUNCTION prevent_admin_audit_mutation();