 ALTER TABLE "ai_messages" ADD COLUMN "knowledge_status" text;--> statement-breakpoint
 ALTER TABLE "ai_messages" ADD COLUMN "evidence" jsonb;--> statement-breakpoint
 ALTER TABLE "ai_messages" ADD COLUMN "conflicts" jsonb;--> statement-breakpoint
 ALTER TABLE "ai_messages" ADD COLUMN "grounding_audit_id" text;--> statement-breakpoint
 CREATE TABLE "ai_grounding_audits" (
	"id" text PRIMARY KEY NOT NULL,
	"correlation_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"motorcycle_id" text NOT NULL,
	"conversation_id" text,
	"applicability_snapshot" jsonb NOT NULL,
	"evidence_references" jsonb NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"confidence" text NOT NULL,
	"knowledge_status" text NOT NULL,
	"result_metadata" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retention_until" timestamp with time zone NOT NULL,
 	CONSTRAINT "ai_grounding_audits_correlation_id_unique" UNIQUE("correlation_id"),
 	CONSTRAINT "ai_grounding_audits_confidence_check" CHECK ("confidence" in ('HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT')),
 CONSTRAINT "ai_grounding_audits_status_check" CHECK ("knowledge_status" in ('MANUFACTURER_VERIFIED', 'MANUFACTURER_SUPPORTED', 'USER_REPORTED', 'MIXED_EVIDENCE', 'INSUFFICIENT_EVIDENCE')),
 	CONSTRAINT "ai_grounding_audits_applicability_object_check" CHECK (jsonb_typeof("applicability_snapshot") = 'object' and "applicability_snapshot" ? 'manufacturer' and "applicability_snapshot" ? 'model' and "applicability_snapshot" ? 'modelYear' and "applicability_snapshot" ? 'engineSize' and "applicability_snapshot" ? 'variant' and "applicability_snapshot" ? 'market' and "applicability_snapshot" ? 'language'),
 	CONSTRAINT "ai_grounding_audits_evidence_array_check" CHECK (jsonb_typeof("evidence_references") = 'array'),
 	CONSTRAINT "ai_grounding_audits_result_metadata_object_check" CHECK (jsonb_typeof("result_metadata") = 'object'),
 	CONSTRAINT "ai_grounding_audits_retention_check" CHECK ("retention_until" > "created_at")
);
--> statement-breakpoint
 ALTER TABLE "ai_grounding_audits" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
 ALTER TABLE "ai_grounding_audits" ALTER COLUMN "motorcycle_id" DROP NOT NULL;--> statement-breakpoint
 ALTER TABLE "ai_grounding_audits" ADD CONSTRAINT "ai_grounding_audits_owner_id_rahal_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rahal_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
 ALTER TABLE "ai_grounding_audits" ADD CONSTRAINT "ai_grounding_audits_motorcycle_id_motorcycles_id_fk" FOREIGN KEY ("motorcycle_id") REFERENCES "public"."motorcycles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
 ALTER TABLE "ai_grounding_audits" ADD CONSTRAINT "ai_grounding_audits_conversation_id_ai_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_conversations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
 ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_grounding_audit_id_ai_grounding_audits_id_fk" FOREIGN KEY ("grounding_audit_id") REFERENCES "public"."ai_grounding_audits"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_grounding_audits_owner_created_idx" ON "ai_grounding_audits" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE INDEX "ai_grounding_audits_retention_idx" ON "ai_grounding_audits" USING btree ("retention_until");--> statement-breakpoint
CREATE INDEX "ai_grounding_audits_motorcycle_created_idx" ON "ai_grounding_audits" USING btree ("motorcycle_id","created_at");