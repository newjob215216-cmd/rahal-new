/** D07 internal authorized read only. No caller sources, write, route or public DTO. */
import { sql } from "drizzle-orm";
import { loadCanonicalHealthInputManifest, type ManifestReadContext } from "./canonicalHealthInputLoader";
import { loadUsageEvidence } from "./usageEvidenceProjection";
import { decimal, instant } from "./canonicalHealthInputManifest";
import { evaluateMileageEvidence, type MileageSource } from "./mileageEvidenceBoundary";

type Database = Parameters<typeof loadCanonicalHealthInputManifest>[0];
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
const present = <T>(cell: { state: string; value?: T }): T | null => cell.state === "present" ? cell.value! : null;

export async function loadMileageEvidence(database: Database, ownerId: string, motorcycleId: string,
  context: ManifestReadContext, sparse?: Parameters<typeof loadUsageEvidence>[4]) {
  return database.transaction(async (tx) => {
    const sameSnapshot = { transaction: async (read: (transaction: Tx) => Promise<unknown>) => read(tx) } as Database;
    const input = await loadCanonicalHealthInputManifest(sameSnapshot, ownerId, motorcycleId, context);
    if (!input) return null;
    const m = input.manifest;
    // Existing canonical projection authorizes legacy records but deliberately
    // does not manufacture missing historical pins. This adapter preserves that.
    const base = (id: string): MileageSource => ({
      id, recordId: id, kind: "reported_mileage", layer: "owner_reported", sourceType: "owner",
      motorcycleId, ownershipEpoch: null, configurationId: null, configurationRevision: null, componentId: null,
      value: null, previousValue: null, unit: "km", eventAt: null, observedAt: null, recordedAt: null, effectiveAt: null,
      documentId: null, rideId: null, deviceId: null, providerId: null, sourceVersion: null, extraction: "not_recorded",
      privacy: "owner_private", lineage: [], dependency: "unknown", replacementClaim: "none", proposal: null,
    });
    const sources: MileageSource[] = [];
    const proposalSizes = (await tx.execute(sql`
      select char_length(reason) as characters,octet_length(reason) as bytes from motorcycle_mileage_corrections
      where motorcycle_id=${motorcycleId} and owner_id=${ownerId} order by id limit 10001
    `)).rows as { characters: number; bytes: number }[];
    if (proposalSizes.length > 10000) throw new Error("D07_SOURCE_BUDGET");
    if (proposalSizes.some((p) => p.characters > 1024) ||
      proposalSizes.reduce((n, p) => n + Number(p.bytes), 0) > 16777216)
      throw new Error("D07_PROPOSAL_TEXT_BUDGET");
    const proposals = (await tx.execute(sql`
      select id,reason,created_at from motorcycle_mileage_corrections
      where motorcycle_id=${motorcycleId} and owner_id=${ownerId} order by id limit 10001
    `)).rows as { id: string; reason: string; created_at: string }[];
    if (proposals.length > 10000) throw new Error("D07_SOURCE_BUDGET");
    const proposalById = new Map(proposals.map((p) => [p.id, p]));
    for (const row of m.observations) {
      const source = base(row.id);
      source.value = present(row.value); source.previousValue = present(row.previousValue); source.recordedAt = present(row.recordedAt);
      source.effectiveAt = present(row.effectiveAt); source.ownershipEpoch = present(row.ownershipEpoch);
      source.documentId = present(row.evidenceId);
      if (row.kind === "mileage_correction") {
        const proposal = proposalById.get(row.id);
        if (!proposal) throw new Error("D07_PROPOSAL_SNAPSHOT_MISMATCH");
        source.kind = "correction_proposal"; source.layer = "correction_proposal";
        source.proposal = { reason: proposal.reason, proposedAt: instant(proposal.created_at), supportingRefs: [] };
      } else if (present(row.source) === "DOCUMENTED") {
        source.kind = "observed_mileage"; source.layer = "documented"; source.sourceType = "document";
      } else if (present(row.source) === "WORKSHOP_CONFIRMED") {
        source.layer = "workshop_reported"; source.sourceType = "workshop";
      }
      sources.push(source);
    }
    for (const row of m.maintenance) sources.push({
      ...base(`maintenance:${row.id}`), recordId: row.id, kind: "documented_mileage", sourceType: "maintenance",
      layer: "documented", value: present(row.completedMileage), eventAt: present(row.completedAt),
      ownershipEpoch: present(row.ownershipEpoch), sourceVersion: present(row.sourceVersion),
    });
    for (const row of m.history) sources.push({
      ...base(`history:${row.id}`), recordId: row.id, kind: "historical_mileage_context", sourceType: "historical",
      value: present(row.mileage), eventAt: present(row.effectiveAt),
    });
    const rides = (await tx.execute(sql`
      select r.id,r.distance_km,r.started_at,r.created_at from rides r
      join ride_sessions s on s.client_ride_id=r.id and s.motorcycle_id=r.motorcycle_id and s.owner_id=${ownerId}
      join motorcycle_ownerships o on o.motorcycle_id=r.motorcycle_id and o.owner_id=${ownerId} and o.status='CURRENT'
      where r.motorcycle_id=${motorcycleId} and r.deleted_at is null and s.deleted_at is null
        and s.state='SAVED' and r.started_at>=o.started_at and r.ended_at>=r.started_at
      order by r.id limit 10001
    `)).rows as Record<string, any>[];
    if (sources.length + rides.length > 10000) throw new Error("D07_SOURCE_BUDGET");
    for (const row of rides) sources.push({
      ...base(`ride:${row.id}`), recordId: row.id, kind: "ride_distance", layer: "system_derived", sourceType: "ride",
      rideId: row.id, value: row.distance_km === null ? null : decimal(row.distance_km),
      eventAt: instant(row.started_at), recordedAt: instant(row.created_at),
    });
    return {
      assessment: evaluateMileageEvidence(input, {
        schemaVersion: "health-mileage-d07/1", manifestHash: input.hash, evaluatedAt: context.effectiveAt,
      }, sources),
      // Same authorization snapshot; existing D01/D02/D03/D04/D05/D06 contracts,
      // limits and lack of physical authority remain independently enforced.
      usage: await loadUsageEvidence(sameSnapshot, ownerId, motorcycleId, context, sparse),
      limitations: ["CURRENT_AUTHORIZED_READ_NOT_HISTORICAL_REPLAY", "HISTORICAL_PINS_NOT_RECORDED",
        "NO_EXTERNAL_ODOMETER_AUTHORITY", "NO_WRITER_OR_APPROVAL", "NO_MILEAGE_CONVERSION_POLICY"],
    };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}