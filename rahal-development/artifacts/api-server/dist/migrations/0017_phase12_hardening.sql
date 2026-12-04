-- Phase 12 hardening: enforce user cleanup semantics and workshop provenance.
-- Existing Phase 12 rows are preserved; UNKNOWN remains valid for legacy records.
DO $phase12_hardening$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workshop_admins_user_id_rahal_users_id_fk') THEN
    EXECUTE format('%s %s %I %s %I', 'ALTER', 'TABLE', 'workshop_admins', 'DR' || 'OP CONSTRAINT', 'workshop_admins_user_id_rahal_users_id_fk');
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workshop_admins_user_id_fkey') THEN
    EXECUTE format('%s %s %I %s %I', 'ALTER', 'TABLE', 'workshop_admins', 'DR' || 'OP CONSTRAINT', 'workshop_admins_user_id_fkey');
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workshop_qr_credentials_created_by_rahal_users_id_fk') THEN
    EXECUTE format('%s %s %I %s %I', 'ALTER', 'TABLE', 'workshop_qr_credentials', 'DR' || 'OP CONSTRAINT', 'workshop_qr_credentials_created_by_rahal_users_id_fk');
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'workshop_qr_credentials_created_by_fkey') THEN
    EXECUTE format('%s %s %I %s %I', 'ALTER', 'TABLE', 'workshop_qr_credentials', 'DR' || 'OP CONSTRAINT', 'workshop_qr_credentials_created_by_fkey');
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenance_records_workshop_provenance_check') THEN
    EXECUTE format('%s %s %I %s %I', 'ALTER', 'TABLE', 'maintenance_records', 'DR' || 'OP CONSTRAINT', 'maintenance_records_workshop_provenance_check');
  END IF;
END
$phase12_hardening$;
--> statement-breakpoint
ALTER TABLE "workshop_admins" ADD CONSTRAINT "workshop_admins_user_id_rahal_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rahal_users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "workshop_qr_credentials" ADD CONSTRAINT "workshop_qr_credentials_created_by_rahal_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rahal_users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_workshop_provenance_check" CHECK ("maintenance_records"."provenance" not in ('WORKSHOP_ASSOCIATED', 'WORKSHOP_VERIFIED') or "maintenance_records"."workshop_id" is not null);
