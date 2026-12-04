import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import {
  CALCULATION_VERSION, IDENTITY_FORMAT,
  type AdmittedHealthIdentity, type IdentityCaptureProof,
} from "./canonicalHealthIdentity";
import { isPostgresQueryTimestamp } from "./canonicalHealthIdentitySchema";
import { captureHealthFreshness, HealthFreshnessChangedError } from "./healthFreshness";
import { resolveAccessibleMotorcycle } from "./garageAccess";
import type { HealthCalculation } from "./healthEngine";

type Admission = {
  guard: ReturnType<typeof captureHealthFreshness>;
  current: AdmittedHealthIdentity;
  proof: IdentityCaptureProof;
  scope: Readonly<{ ownerId: string; asOf: Date }>;
  result: HealthCalculation;
};

function failure(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

/**
 * Non-activating store seam, not a transaction/admission engine.
 * Caller MUST supply the bounded connection, qualified native protection,
 * independently admitted C*, and C0 result from the same certified load.
 * It MUST hold protection until acknowledged commit. This helper cannot prove
 * those preconditions or turn caller proof literals into authorization.
 */
export async function storeCanonicalHealthSnapshot(tx: any, admission: Admission) {
  const { guard, current, proof, scope } = admission;
  const result = structuredClone(admission.result);
  if (proof.sourceBoundary !== "health-v9-raw-query-text-1" ||
      !isPostgresQueryTimestamp(current.ownership.startedAt, "motorcycle_ownerships.started_at")) {
    throw failure("HEALTH_PRODUCTION_SOURCE_NOT_ADMITTED");
  }
  const t = await import("@workspace/db");
  if (!await resolveAccessibleMotorcycle(tx, t, scope.ownerId, guard.motorcycleId)) return null;
  const epoch = (await tx.execute(sql`
    select id, started_at from motorcycle_ownerships
    where motorcycle_id=${guard.motorcycleId} and owner_id=${scope.ownerId} and status='CURRENT'
    limit 1
  `)).rows[0];
  if (epoch?.id !== guard.ownershipEpoch ||
      epoch.started_at !== current.ownership.startedAt.value) throw new HealthFreshnessChangedError();
  guard.assertCurrent(current, proof, scope);
  if (result.calculatedAt !== guard.calculationAsOf ||
      result.calculationVersion !== CALCULATION_VERSION) throw failure("HEALTH_RESULT_CAPTURE_MISMATCH");
  const categoryIds = result.categories.map(category => category.id);
  if (categoryIds.length !== 10 || new Set(categoryIds).size !== 10) throw failure("HEALTH_CATEGORY_SET_INVALID");

  async function lookup() {
    return (await tx.execute(sql`
      select * from health_snapshots
      where motorcycle_id=${guard.motorcycleId}
        and ownership_epoch=${guard.ownershipEpoch}
        and calculation_version=${CALCULATION_VERSION}
        and identity_format='health-v9-option-b-1'
        and input_fingerprint=${guard.digest}
      limit 1
    `)).rows[0];
  }
  let snapshot = await lookup();
  if (!snapshot) {
    const inserted = (await tx.execute(sql`
      insert into health_snapshots
        (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,
         identity_format,input_fingerprint,calculated_at,overall_score,overall_status,
         evidence_coverage,confidence,warnings,positive_factors,negative_factors,
         missing_evidence,source_references)
      values
        (${randomUUID()},${guard.motorcycleId},${guard.ownershipEpoch},${epoch.started_at},
         ${CALCULATION_VERSION},${IDENTITY_FORMAT},${guard.digest},${result.calculatedAt},
         ${result.overallScore},${result.overallStatus},${result.evidenceCoverage},${result.confidence},
         ${JSON.stringify(result.warnings.slice(0,20))},${JSON.stringify(result.positiveFactors.slice(0,10))},
         ${JSON.stringify(result.negativeFactors.slice(0,10))},${JSON.stringify(result.missingEvidence.slice(0,20))},
         ${JSON.stringify(["PHASE7_MAINTENANCE","PHASE8_HISTORY"])})
      on conflict
        (motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint)
      where identity_format='health-v9-option-b-1'
      do nothing returning *
    `)).rows[0];
    snapshot = inserted ?? await lookup();
    if (!snapshot) throw failure("HEALTH_CANONICAL_WINNER_MISSING");
    if (inserted) for (const category of result.categories) await tx.execute(sql`
      insert into health_category_results
        (id,snapshot_id,category_id,score,status,confidence,evidence_coverage,
         positive_factors,negative_factors,warnings,missing_evidence,evidence_count)
      values
        (${randomUUID()},${snapshot.id},${category.id},${category.score},${category.status},
         ${category.confidence},${category.evidenceCoverage},
         ${JSON.stringify(category.positiveFactors.slice(0,10))},${JSON.stringify(category.negativeFactors.slice(0,10))},
         ${JSON.stringify(category.warnings.slice(0,20))},${JSON.stringify(category.missingEvidence.slice(0,20))},
         ${category.evidenceCount})
    `);
  }
  const categories = (await tx.execute(sql`
    select * from health_category_results where snapshot_id=${snapshot.id}
    order by category_id limit 11
  `)).rows;
  if (categories.length !== categoryIds.length ||
      new Set(categories.map((row: any) => row.category_id)).size !== categoryIds.length ||
      categories.some((row: any) => !categoryIds.includes(row.category_id))) {
    throw failure("HEALTH_CANONICAL_CATEGORIES_INCOMPLETE");
  }
  return { snapshot, categories };
}
