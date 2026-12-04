/** Internal, read-only D06 adapter. No public route, location DTO or write path. */
import { sql } from "drizzle-orm";
import { createManifestReadContext, loadCanonicalHealthInputManifest } from "./canonicalHealthInputLoader";
import { projectComponentProfiles } from "./componentProfileProjection";
import { evaluateSparseEligibility } from "./sparseEvidenceEligibility";
import type { CausalRuleRegistry } from "./incidentCausalBoundary";
import { decimal, instant } from "./canonicalHealthInputManifest";
import { evaluateUsageEvidence, inspectUsageBulk, usageSourceSchema, type UsageSource, type UsageRequest } from "./usageEvidenceBoundary";

type Database = Parameters<typeof loadCanonicalHealthInputManifest>[0];
type Context = ReturnType<typeof createManifestReadContext>;
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export async function loadUsageEvidence(
  database: Database, ownerId: string, motorcycleId: string, context: Context,
  sparse?: { request: unknown; graph: unknown; rules: CausalRuleRegistry },
) {
  return database.transaction(async (tx) => {
    // Run the unchanged loader's authorization/entitlements and canonical queries
    // on THIS repeatable-read snapshot, not a separately authorized later read.
    const sameSnapshot = { transaction: async (read: (transaction: Tx) => Promise<unknown>) => read(tx) } as Database;
    const current = await loadCanonicalHealthInputManifest(sameSnapshot, ownerId, motorcycleId, context);
    if (!current) return null;
    // rides do not persist owner, epoch or configuration pins. Session owner is
    // a necessary access restriction, NOT an inferred historical epoch.
    // Exclude legacy unbound rows and a ride crossing the current epoch start.
    // No route is selected until current owner and interval access pass.
    const rows = (await tx.execute(sql`
      select r.id,r.motorcycle_id,r.started_at,r.ended_at,r.created_at,
        r.distance_km,r.duration_seconds,
        octet_length(r.route::text) as route_bytes
      from rides r join ride_sessions s on s.client_ride_id=r.id
        and s.motorcycle_id=r.motorcycle_id and s.owner_id=${ownerId}
      join motorcycle_ownerships o on o.motorcycle_id=r.motorcycle_id
        and o.owner_id=${ownerId} and o.status='CURRENT'
      where r.motorcycle_id=${motorcycleId} and r.deleted_at is null and s.deleted_at is null
        and s.state='SAVED' and r.started_at >= o.started_at
        and r.ended_at is not null and r.ended_at >= r.started_at
      order by r.id limit 65
    `)).rows as Record<string, any>[];
    if (rows.length > 64) throw new Error("D06_RIDE_WINDOW_BUDGET");
    // TOAST/compressed column size is not transport size. Check the whole
    // uncompressed window before requesting ANY route payload from PostgreSQL.
    if (rows.reduce((bytes, row) => bytes + Number(row.route_bytes ?? 0), 0) > 8388608)
      throw new Error("D06_ROUTE_TRANSPORT_BUDGET");
    const sources: UsageSource[] = [];
    for (const row of rows) {
      const route = row.route_bytes === null ? null : ((await tx.execute(sql`
        select route from rides where id=${row.id} and motorcycle_id=${motorcycleId}
      `)).rows[0] as { route: unknown }).route;
      inspectUsageBulk(route);
      const base: UsageSource = {
        id: `${row.id}:ride`, recordId: row.id, collection: "ride", motorcycleId: row.motorcycle_id,
        ownershipEpoch: null, configurationId: null, configurationRevision: null,
        sourceKind: "app_reported", providerId: null, deviceId: null, sourceVersion: null,
        acquiredAt: null, observedAt: instant(row.started_at), recordedAt: instant(row.created_at),
        effectiveAt: null, endedAt: instant(row.ended_at), calibration: "unknown",
        precision: "unknown", privacy: "owner_private", lineage: [], dependency: "original_record",
        conflict: "unknown", class: "ride", measurement: null, points: [], samples: [],
      };
      sources.push(base);
      if (route !== null) {
        if (!Array.isArray(route)) throw new Error("D06_ROUTE_SHAPE");
        sources.push(usageSourceSchema.parse({ ...base, id: `${row.id}:route`, class: "route",
          // Only timestamp absence normalization. All unknown point fields remain
          // present for strict rejection; no authority stripping.
          points: route.map((p: Record<string, unknown>) => ({ ...p, timestamp: p.timestamp ?? null })),
          lineage: [base.id], dependency: "copied" }));
      }
      if (row.distance_km !== null) sources.push({ ...base, id: `${row.id}:distance`, class: "distance",
        measurement: { type: "distance", value: decimal(row.distance_km), unit: "km" }, lineage: [base.id], dependency: "copied" });
      if (row.duration_seconds !== null) sources.push({ ...base, id: `${row.id}:duration`, class: "duration",
        measurement: { type: "duration", value: decimal(row.duration_seconds), unit: "s" }, lineage: [base.id], dependency: "copied" });
    }
    const request: UsageRequest = {
      schemaVersion: "health-usage-d06/1", manifestHash: current.hash, evaluatedAt: context.effectiveAt,
      requests: sources.map((s) => ({ key: s.id, class: s.class, sourceRefs: [s.id], status: "available" })),
    };
    // Request limit (256) is independent of bulk point limit. Never truncate.
    return {
      assessment: evaluateUsageEvidence(current, request, sources),
      componentProfiles: projectComponentProfiles(current.manifest),
      sparseEvidence: sparse ? evaluateSparseEligibility(current, sparse.request, sparse.graph, sparse.rules) : null,
      currentConfiguration: current.manifest.configuration,
      limitations: ["CURRENT_AUTHORIZED_READ_NOT_HISTORICAL_REPLAY", "RIDE_EPOCH_NOT_RECORDED",
        "RIDE_CONFIGURATION_PIN_NOT_RECORDED", "DEVICE_METADATA_NOT_AUTHENTICATED",
        "LEGACY_RIDES_WITHOUT_OWNER_SESSION_WITHHELD", "NO_LOCATION_DISCLOSURE"],
    };
  }, { isolationLevel: "repeatable read", accessMode: "read only" });
}