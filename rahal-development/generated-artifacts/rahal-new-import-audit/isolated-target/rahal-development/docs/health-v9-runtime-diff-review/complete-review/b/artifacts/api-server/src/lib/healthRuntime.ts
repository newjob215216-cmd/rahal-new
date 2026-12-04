import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import type { Pool } from "pg";
import * as tables from "@workspace/db/schema";
import { ownedHealthPhase } from "./healthPhaseExecutor";
import { protectHealth, assertCanonicalStorage } from "./healthProtection";
import { resolveAccessibleMotorcycle } from "./garageAccess";
import { calculateHealth, HEALTH_CATEGORIES } from "./healthEngine";
import { admitLiveFrame } from "./healthLiveAdmission";

export function isHealthPath(path: string): boolean {
  return /^\/motorcycles\/[^/]+\/health(?:\/(?:categories|explanation|recalculate|history))?\/?$/.test(path);
}
function detachedRequest(req: any) {
  return { query: structuredClone(req.query) };
}
async function authorize(db: any, query: any, owner: string, bike: string) {
  await protectHealth(db, query, owner, bike);
  return resolveAccessibleMotorcycle(db, tables, owner, bike);
}
export async function calculateOwnedHealth(pool: Pool, bike: string, owner: string, req: any) {
  const instant = Date.now();
  const request = detachedRequest(req);
  const loader = await import("../routes/healthIntelligence");
  const initial = await ownedHealthPhase(pool, "capture", async (db, query) => {
    await assertCanonicalStorage(query);
    if (!await authorize(db, query, owner, bike)) return null;
    const style = await query("show DateStyle");
    if (!String(style.rows[0]?.DateStyle).startsWith("ISO,")) throw new Error("Health DateStyle unsupported");
    const frame = await loader.loadHealthSourceFrame(db, bike, owner, new Date(instant), request as any);
    return frame ? admitLiveFrame(frame, instant) : null;
  });
  if (!initial) return null;
  // Only the detached input crosses Y0. The calculator does no DB/request reads.
  const result = calculateHealth(initial.numericalInput());
  return ownedHealthPhase(pool, "current", async (db, query) => {
    await assertCanonicalStorage(query);
    if (!await authorize(db, query, owner, bike)) return null;
    const style = await query("show DateStyle");
    if (!String(style.rows[0]?.DateStyle).startsWith("ISO,")) throw new Error("Health DateStyle unsupported");
    const frame = await loader.loadHealthSourceFrame(db, bike, owner, new Date(instant), request as any);
    if (!frame) throw Object.assign(new Error("Health source disappeared"), { code: "HEALTH_INPUT_CHANGED" });
    const current = admitLiveFrame(frame, instant);
    initial.assertCurrent(current, owner, owner);
    // Same-identity arbitration is nonwaiting among the compatible writer set.
    // This is not claimed to fence old binaries or uncontrolled native writers.
    const key = `health-v9-option-b-1:${bike}:${initial.epoch}:${initial.digest}`;
    const lock = await query("select pg_try_advisory_xact_lock(hashtextextended($1,0)) as acquired", [key]);
    if (lock.rows[0]?.acquired !== true) throw Object.assign(new Error("Health identity busy"), { code: "HEALTH_IDENTITY_BUSY" });
    const lookup = async () => (await db.execute(sql`
      select * from health_snapshots where motorcycle_id=${bike} and ownership_epoch=${initial.epoch}
      and calculation_version='9.0.0' and identity_format='health-v9-option-b-1'
      and input_fingerprint=${initial.digest} limit 1 for update nowait`)).rows[0];
    let row = await lookup();
    if (!row) {
      const inserted = (await db.execute(sql`
        insert into health_snapshots
          (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,identity_format,
           input_fingerprint,calculated_at,overall_score,overall_status,evidence_coverage,confidence,
           warnings,positive_factors,negative_factors,missing_evidence,source_references)
        values (${randomUUID()},${bike},${initial.epoch},${initial.ownershipStartedAt},'9.0.0',
          'health-v9-option-b-1',${initial.digest},${result.calculatedAt},${result.overallScore},
          ${result.overallStatus},${result.evidenceCoverage},${result.confidence},
          ${JSON.stringify(result.warnings.slice(0,20))},${JSON.stringify(result.positiveFactors.slice(0,10))},
          ${JSON.stringify(result.negativeFactors.slice(0,10))},${JSON.stringify(result.missingEvidence.slice(0,20))},
          ${JSON.stringify(["PHASE7_MAINTENANCE","PHASE8_HISTORY"])})
        on conflict (motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint)
        where identity_format='health-v9-option-b-1' do nothing returning *`)).rows[0];
      row = inserted ?? await lookup();
      if (!row) throw new Error("Health canonical winner missing");
      if (inserted) for (const category of result.categories) await db.execute(sql`
        insert into health_category_results
          (id,snapshot_id,category_id,score,status,confidence,evidence_coverage,positive_factors,
           negative_factors,warnings,missing_evidence,evidence_count)
        values (${randomUUID()},${row.id},${category.id},${category.score},${category.status},
          ${category.confidence},${category.evidenceCoverage},
          ${JSON.stringify(category.positiveFactors.slice(0,10))},${JSON.stringify(category.negativeFactors.slice(0,10))},
          ${JSON.stringify(category.warnings.slice(0,20))},${JSON.stringify(category.missingEvidence.slice(0,20))},
          ${category.evidenceCount})`);
    }
    const categories = (await db.execute(sql`select * from health_category_results
      where snapshot_id=${row.id} order by category_id limit 11`)).rows;
    const expected = HEALTH_CATEGORIES.map((c: any) => typeof c === "string" ? c : c.id);
    if (categories.length !== expected.length || new Set(categories.map((c: any)=>c.category_id)).size !== expected.length ||
        categories.some((c: any)=>!expected.includes(c.category_id))) throw new Error("Health categories incomplete");
    return loader.healthSnapshotDto(row, categories.map(loader.healthCategoryDto), {
      ...initial.context, severeUseConditions: [...initial.conditions],
    });
  });
}

// Separate sub-diff caller: only Health history, not routes/history resources.
export async function readOwnedHealthHistory(pool: Pool, bike: string, owner: string) {
  return ownedHealthPhase(pool, "history", async (db, query) => {
    if (!await authorize(db, query, owner, bike)) return null;
    const epoch = (await db.execute(sql`select id from motorcycle_ownerships
      where motorcycle_id=${bike} and owner_id=${owner} and status='CURRENT' limit 1`)).rows[0];
    if (!epoch) return { motorcycleId: bike, snapshots: [] };
    const rows = (await db.execute(sql`select * from health_snapshots
      where motorcycle_id=${bike} and ownership_epoch=${epoch.id}
      order by calculated_at desc,id desc limit 100 for update nowait`)).rows;
    const loader = await import("../routes/healthIntelligence");
    const snapshots = [];
    for (const row of rows) {
      const categories = (await db.execute(sql`select * from health_category_results
        where snapshot_id=${row.id} order by category_id limit 10 for share nowait`)).rows;
      // No invented context, source IDs, format or provenance fields in old DTOs.
      snapshots.push(loader.healthSnapshotDto(row, categories.map(loader.healthCategoryDto)));
    }
    return { motorcycleId: bike, snapshots };
  });
}