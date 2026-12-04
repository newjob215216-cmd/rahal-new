import { sql } from "drizzle-orm";
import { z } from "zod";
import {
  canonicalizeHealthInputs, instant, labelCell, missing, unavailable, valueCell,
  manifestInputSchema, manifestMeasurementSchema, type ManifestGeneration, type ManifestInput,
} from "./canonicalHealthInputManifest";
import { healthEligibilityForResponse } from "./healthEligibility";
import { measurementAdjudication, type MeasurementSubject } from "./measurementAdjudication";

const trustedContexts = new WeakSet<object>();
const contextSchema = manifestInputSchema.shape.generation;
/** Server code only: do not construct this capability from a request body. */
export function createManifestReadContext(generation: ManifestGeneration, effectiveAt: Date) {
  const context = Object.freeze({ generation: Object.freeze(contextSchema.parse(generation)), effectiveAt: instant(effectiveAt) });
  trustedContexts.add(context);
  return context;
}
export type ManifestReadContext = ReturnType<typeof createManifestReadContext>;
type Database = Pick<typeof import("@workspace/db")["db"], "transaction">;
type Row = Record<string, any>;
const provenances = ["OWNER_REPORTED", "SYSTEM_TRACKED", "DOCUMENT_PROVIDED", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED", "MIXED_EVIDENCE", "UNKNOWN", "LEGACY"];
const sources = ["INITIAL_OWNER_REPORTED", "SYSTEM_TRACKED", "MANUAL_ENTRY", "MAINTENANCE_RECORD", "DOCUMENTED", "WORKSHOP_CONFIRMED", "CORRECTED", "UNKNOWN"];
const semantics = (row: Row, subject: MeasurementSubject) => {
  const measurement = manifestMeasurementSchema.parse(measurementAdjudication(row, subject));
  // Select only this legacy documentary-claim boolean, never the private path.
  if (subject === "maintenance_record" && row.has_receipt === true) measurement.states.documented = true;
  return { measurement, eligibility: manifestInputSchema.shape.eligibility.parse(healthEligibilityForResponse(subject === "component" ? "component" : "input", measurement.states.conflicted)) };
};
const dimension = (value: string | null | undefined) => value === "UNKNOWN" ? { state: "unknown" as const } : valueCell(value);

/**
 * Functional, internal-only adapter over the CURRENT authorized DB read view.
 * Not a V9 loader replacement and not an historical/as-of replay query.
 * Read-only repeatable-read prevents a multi-query mixed-epoch input set.
 * No HTTP route, writes, retained copy, raw artifact lookup or snapshot access.
 */
export async function loadCanonicalHealthInputManifest(
  database: Database, ownerId: string, motorcycleId: string, context: ManifestReadContext,
) {
  if (!trustedContexts.has(context)) throw new Error("Trusted server manifest context required");
  z.string().min(1).parse(ownerId);
  z.string().min(1).parse(motorcycleId);
  return database.transaction(async (tx) => {
    // Authorize before any child/configuration query; never inspect a foreign
    // bike and then attempt to redact its rows.
    const bike = (await tx.execute(sql`
      select b.id,b.revision,b.configuration_id,b.current_mileage,b.garage_access_type,
             o.id as epoch,o.started_at
      from motorcycles b left join motorcycle_ownerships o
        on o.motorcycle_id=b.id and o.owner_id=${ownerId} and o.status='CURRENT'
      where b.id=${motorcycleId} and b.owner_id=${ownerId} and b.deleted_at is null
      limit 1
    `)).rows[0] as Row | undefined;
    if (!bike) return null;
    // Existing garage entitlements also apply; this read model must not invoke
    // the mutating legacy reconciliation helper merely to produce a manifest.
    const access = (await tx.execute(sql`
      select
        1 + coalesce((select sum(quantity) from billing_entitlements
          where user_id=${ownerId} and kind='purchased_garage_slots' and status='ACTIVE'),0) as owned_capacity,
        exists(select 1 from billing_subscriptions where user_id=${ownerId}
          and status in ('ACTIVE','GRACE_PERIOD','PAST_DUE','CANCELED')
          and current_period_ends_at > current_timestamp) as plus,
        (select count(*) from motorcycles b where b.owner_id=${ownerId} and b.deleted_at is null
          and (b.created_at,b.id) <= (select created_at,id from motorcycles where id=${motorcycleId})) as position
    `)).rows[0] as Row;
    if (Number(access.position) > Math.max(Number(access.owned_capacity), access.plus ? 5 : 0) ||
      (bike.garage_access_type !== "OWNED" && !access.plus)) {
      throw Object.assign(new Error("Manifest input access unavailable under current garage entitlements"), { code: "GARAGE_MOTORCYCLE_LOCKED" });
    }
    const configuration = bike.configuration_id == null ? undefined : (await tx.execute(sql`
      select manufacturer,model,model_year,engine_size,market,variant,language,supported
      from motorcycle_configurations where id=${bike.configuration_id}
    `)).rows[0] as Row | undefined;
    const components = (await tx.execute(sql`
      select id,configuration_id,component_type_id,slot_key,component_profile_id,profile_version_snapshot,
        revision,state,fitment_status,provenance,is_oem,installed_at,removed_at,installed_mileage,removed_mileage,
        (parameter_override_reason='WITHHELD_ON_OWNERSHIP_TRANSFER' or assignment_parameter_override_reason='WITHHELD_ON_OWNERSHIP_TRANSFER') as overrides_redacted
      from motorcycle_components
      where motorcycle_id=${motorcycleId} and owner_id=${ownerId} and ownership_epoch=${bike.epoch ?? null}
    `)).rows as Row[];
    const maintenance = (await tx.execute(sql`
      select id,maintenance_rule_id,schedule_id,completed_mileage,completed_at,verification,provenance,evidence_tier,
        (receipt_url is not null and length(receipt_url)>0) as has_receipt
      from maintenance_records where motorcycle_id=${motorcycleId}
    `)).rows as Row[];
    const evidence = (await tx.execute(sql`
      select id,evidence_type,created_at from motorcycle_evidence
      where motorcycle_id=${motorcycleId} and owner_id=${ownerId}
    `)).rows as Row[];
    const evidenceLinks = (await tx.execute(sql`
      select l.component_instance_id,l.evidence_id,l.created_at from component_evidence_links l
      join motorcycle_components c on c.id=l.component_instance_id and c.motorcycle_id=l.motorcycle_id
        and c.owner_id=${ownerId} and c.ownership_epoch=${bike.epoch ?? null}
      join motorcycle_evidence e on e.id=l.evidence_id and e.motorcycle_id=l.motorcycle_id and e.owner_id=${ownerId}
      where l.motorcycle_id=${motorcycleId} and l.owner_id=${ownerId} and l.ownership_epoch=${bike.epoch ?? null}
    `)).rows as Row[];
    // No name, storage key, document type (free text), contents or receipt path.
    const documents = (await tx.execute(sql`
      select id,created_at from motorcycle_documents where motorcycle_id=${motorcycleId}
    `)).rows as Row[];
    const events = (await tx.execute(sql`
      select m.id,m.mileage,m.source,m.provenance,m.recorded_at,
        e.id as authorized_evidence_id
      from motorcycle_mileage_events m left join motorcycle_evidence e
        on e.id=m.evidence_id and e.motorcycle_id=m.motorcycle_id and e.owner_id=${ownerId}
      where m.motorcycle_id=${motorcycleId} and m.owner_id=${ownerId}
    `)).rows as Row[];
    const corrections = (await tx.execute(sql`
      select m.id,m.previous_mileage,m.corrected_mileage,m.source,m.status,m.created_at,
        e.id as authorized_evidence_id
      from motorcycle_mileage_corrections m left join motorcycle_evidence e
        on e.id=m.evidence_id and e.motorcycle_id=m.motorcycle_id and e.owner_id=${ownerId}
      where m.motorcycle_id=${motorcycleId} and m.owner_id=${ownerId}
    `)).rows as Row[];
    const history = (await tx.execute(sql`
      select h.id,h.event_type,h.event_at,h.mileage,h.provenance,h.revision from motorcycle_history_events h
      where h.motorcycle_id=${motorcycleId} and h.tombstone=false
        and not exists(select 1 from motorcycle_history_events c where c.correction_of=h.id and c.motorcycle_id=h.motorcycle_id)
    `)).rows as Row[];
    const input: ManifestInput = {
      generation: context.generation, effectiveAt: valueCell(context.effectiveAt),
      motorcycle: { id: bike.id, revision: valueCell(bike.revision) },
      configuration: {
        id: valueCell(bike.configuration_id), revision: unavailable("not_recorded"),
        basis: "present_catalog_not_historical_pin",
        manufacturer: configuration ? valueCell(configuration.manufacturer) : unavailable("not_selected"),
        model: configuration ? valueCell(configuration.model) : unavailable("not_selected"),
        modelYear: configuration ? valueCell(configuration.model_year) : unavailable("not_selected"),
        engineSize: configuration ? dimension(configuration.engine_size) : unavailable("not_selected"),
        market: configuration ? dimension(configuration.market) : unavailable("not_selected"),
        variant: configuration ? dimension(configuration.variant) : unavailable("not_selected"),
        language: configuration ? dimension(configuration.language) : unavailable("not_selected"),
        // A catalog support flag is a catalog claim, not physical eligibility.
        support: configuration ? valueCell(configuration.supported ? "supported" : "unsupported") : missing(),
      },
      scope: { kind: "authorized_current_read", epoch: valueCell(bike.epoch), startedAt: valueCell(bike.started_at) },
      mileage: { value: valueCell(bike.current_mileage), semantic: "application_current_value",
        physicalAuthority: "not_established", lineage: "not_established" },
      components: components.map((r) => ({
        id: r.id, configurationId: valueCell(r.configuration_id), typeId: valueCell(r.component_type_id), slot: valueCell(r.slot_key),
        profileId: valueCell(r.component_profile_id), immutableProfileVersion: valueCell(r.profile_version_snapshot),
        revision: valueCell(r.revision), state: labelCell(r.state, ["STAGED", "CURRENT", "REMOVED"]),
        fitment: labelCell(r.fitment_status, ["CONFIRMED", "UNCONFIRMED", "INCOMPATIBLE", "NOT_APPLICABLE"]),
        provenance: labelCell(r.provenance, provenances), isOem: valueCell(r.is_oem),
        installedAt: valueCell(r.installed_at), removedAt: valueCell(r.removed_at),
        installedMileage: valueCell(r.installed_mileage), removedMileage: valueCell(r.removed_mileage),
        overrides: unavailable(r.overrides_redacted ? "redacted" : "privacy_excluded"), ...semantics(r, "component"),
      })),
      maintenance: maintenance.map((r) => ({
        id: r.id, ruleId: valueCell(r.maintenance_rule_id), scheduleId: valueCell(r.schedule_id),
        completedMileage: valueCell(r.completed_mileage), completedAt: valueCell(r.completed_at),
        verification: labelCell(r.verification, ["owner_recorded", "document_verified", "workshop_verified", "verified"]),
        provenance: labelCell(r.provenance, provenances), evidenceTier: labelCell(r.evidence_tier, ["SELF_REPORTED", "VERIFIED_OCR", "WORKSHOP_VERIFIED", "MANUFACTURER_VERIFIED"]),
        ownershipEpoch: unavailable("not_recorded"), sourceVersion: unavailable("not_selected"),
        privateWork: unavailable("privacy_excluded"), ...semantics(r, "maintenance_record"),
      })),
      evidence: [
        ...evidence.map((r) => ({ id: r.id, kind: "evidence" as const, provenance: labelCell(r.evidence_type, provenances),
          createdAt: valueCell(r.created_at), availability: "authorized_row_only" as const,
          authority: "not_established" as const, contents: unavailable("privacy_excluded") })),
        ...documents.map((r) => ({ id: r.id, kind: "document" as const, provenance: missing(),
          createdAt: valueCell(r.created_at), availability: "authorized_row_only" as const,
          authority: "not_established" as const, contents: unavailable("privacy_excluded") })),
      ],
      evidenceLinks: evidenceLinks.map((r) => ({
        componentId: r.component_instance_id, evidenceId: r.evidence_id, createdAt: valueCell(r.created_at),
      })),
      observations: [
        ...events.map((r) => ({
          id: r.id, kind: "mileage_event" as const, value: valueCell(r.mileage), previousValue: missing(),
          source: labelCell(r.source, sources), provenance: labelCell(r.provenance, provenances),
          recordedAt: valueCell(r.recorded_at), effectiveAt: unavailable("not_recorded"), ownershipEpoch: unavailable("not_recorded"),
          evidenceId: r.authorized_evidence_id ? valueCell(r.authorized_evidence_id) : unavailable("not_selected"),
          ...semantics(r, "mileage_event"),
        })),
        ...corrections.map((r) => ({
          id: r.id, kind: "mileage_correction" as const, value: valueCell(r.corrected_mileage), previousValue: valueCell(r.previous_mileage),
          source: labelCell(r.source, sources), provenance: missing(), recordedAt: valueCell(r.created_at), effectiveAt: unavailable("not_recorded"),
          ownershipEpoch: unavailable("not_recorded"),
          evidenceId: r.authorized_evidence_id ? valueCell(r.authorized_evidence_id) : unavailable("not_selected"),
          // Existing predicate expects camel-case, not raw SQL snake-case.
          ...semantics({ ...r, previousMileage: r.previous_mileage, correctedMileage: r.corrected_mileage }, "mileage_correction"),
        })),
      ],
      history: history.map((r) => ({ id: r.id,
        eventType: labelCell(r.event_type, ["NOTE", "DAMAGE", "INCIDENT", "MAINTENANCE", "OWNERSHIP_TRANSFER", "COMPONENT"]),
        effectiveAt: valueCell(r.event_at), mileage: valueCell(r.mileage), provenance: labelCell(r.provenance, provenances),
        revision: valueCell(r.revision), details: unavailable("privacy_excluded") })),
      eligibility: manifestInputSchema.shape.eligibility.parse(healthEligibilityForResponse("motorcycle")),
    };
    return canonicalizeHealthInputs(input);
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}