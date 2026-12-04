import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import * as tables from "@workspace/db/schema";
import type { Phase, Scope } from "./healthPhaseExecutor";
import { establishProtectedCollection } from "./healthPhaseExecutor";
import { protectHealth, assertCanonicalStorage } from "./healthProtection";
import { resolveAccessibleMotorcycle, PLUS_STATUSES, GarageLockedError } from "./garageAccess";
import { provisionDevelopmentMockCredits } from "./aiCredits";
import { DEVELOPMENT_MOCK_USER_ID } from "./developmentMockAuth";
import { admitLiveFrame, computedHealth, assertCaptureCurrent } from "./healthLiveAdmission";
import { HEALTH_CATEGORIES } from "./healthEngine";
import { liveHealthEvaluationDto } from "./healthEvaluationDto";

// Trusted fixed domain actions. This factory never exposes its db/query
// arguments. Public methods accept no SQL, callback, db, parser or provenance.
export function createHealthActions(db:any,query:any,scope:Scope,phase:Phase,active:()=>boolean) {
  let pending=0,used=false,authorized=false,deliveryUntil=Infinity;
  const check=()=>{if(!active())throw Error("Closed Health capability");};
  const once=async<T>(allowed:Phase[],body:()=>Promise<T>)=>{
    check();
    if(used||pending||!allowed.includes(phase))throw Error("Health action not available");
    used=true;pending++;
    try{return await body();}finally{pending--;}
  };
  const authorize=async()=>{
    if(!await protectHealth(db,query,scope.owner,scope.bike))return false;
    if(!await resolveAccessibleMotorcycle(db,tables,scope.owner,scope.bike))return false;
    const bike=(await db.execute(sql`select garage_access_type from motorcycles
      where id=${scope.bike} and owner_id=${scope.owner} and deleted_at is null`)).rows[0];
    if(!bike)throw Error("Authorized motorcycle disappeared");
    if(bike.garage_access_type==="SUBSCRIPTION_ONLY") {
      const subscriptions=(await db.execute(sql`select status,current_period_ends_at
        from billing_subscriptions where user_id=${scope.owner}`)).rows;
      deliveryUntil=Math.max(0,...subscriptions.filter((s:any)=>PLUS_STATUSES.has(s.status))
        .map((s:any)=>new Date(s.current_period_ends_at).getTime()).filter(Number.isFinite));
    }
    authorized=true;
    return true;
  };
  const collect=async()=>{
    const style=(await query("show DateStyle")).rows[0]?.DateStyle;
    const zone=(await query("show TimeZone")).rows[0]?.TimeZone;
    establishProtectedCollection(db,scope,style,zone);
    const loader=await import("../routes/healthIntelligence");
    const frame=await loader.loadHealthSourceFrame(db,scope.bike,scope.owner,new Date(scope.instant),scope.request as any);
    if(!frame)throw Object.assign(Error("Health source disappeared"),{code:"HEALTH_INPUT_CHANGED"});
    return admitLiveFrame(frame,scope.instant);
  };
  const checkDelivery=()=>{
    check();
    if(authorized&&Date.now()>=deliveryUntil)
      throw new GarageLockedError();
  };
  return Object.freeze({
    pending:()=>pending,
    checkDelivery,
    bootstrap:()=>once(["bootstrap"],async()=>{
      if(scope.owner!==DEVELOPMENT_MOCK_USER_ID)throw Error("Invalid mock bootstrap principal");
      await db.insert(tables.usersTable).values({id:scope.owner,email:"dev-local-tester@rahal.invalid",
        displayName:"Developer Mock User"}).onConflictDoNothing({target:tables.usersTable.id});
      await db.insert(tables.syncOwnerStateTable).values({ownerId:scope.owner,clearEpoch:0}).onConflictDoNothing();
      await provisionDevelopmentMockCredits(db,tables,new Date());
      return null;
    }),
    capture:()=>once(["capture"],async()=>{
      if(!await authorize())return null;
      await assertCanonicalStorage(query);
      return collect();
    }),
    current:(computed:object)=>once(["current"],async()=>{
      const initial=computedHealth(computed);
      if(initial.owner!==scope.owner||initial.bike!==scope.bike||initial.instant!==scope.instant)
        throw Error("Computed Health scope mismatch");
      if(!await authorize())return null;
      await assertCanonicalStorage(query);
      const current=await collect();
      assertCaptureCurrent(initial.capture,current,scope);
      // No identity lookup occurs before complete byte AND separate context guards.
      const capture=current;
      const result=initial.result;
      const key=`health-v9-option-b-1:${scope.bike}:${capture.epoch}:${capture.digest}`;
      const lock=await query("select pg_try_advisory_xact_lock(hashtextextended($1,0)) as acquired",[key]);
      if(lock.rows[0]?.acquired!==true)
        throw Object.assign(Error("Health identity busy"),{code:"HEALTH_IDENTITY_BUSY"});
      const lookup=async()=>(await db.execute(sql`select * from health_snapshots
        where motorcycle_id=${scope.bike} and ownership_epoch=${capture.epoch}
        and calculation_version='9.0.0' and identity_format='health-v9-option-b-1'
        and input_fingerprint=${capture.digest} limit 1 for update nowait`)).rows[0];
      let row=await lookup();
      if(!row) {
        const inserted=(await db.execute(sql`insert into health_snapshots
          (id,motorcycle_id,ownership_epoch,ownership_started_at,calculation_version,identity_format,
           input_fingerprint,calculated_at,overall_score,overall_status,evidence_coverage,confidence,
           warnings,positive_factors,negative_factors,missing_evidence,source_references)
          values (${randomUUID()},${scope.bike},${capture.epoch},${capture.ownershipStartedAt},'9.0.0',
            'health-v9-option-b-1',${capture.digest},${result.calculatedAt},${result.overallScore},
            ${result.overallStatus},${result.evidenceCoverage},${result.confidence},
            ${JSON.stringify(result.warnings.slice(0,20))},${JSON.stringify(result.positiveFactors.slice(0,10))},
            ${JSON.stringify(result.negativeFactors.slice(0,10))},${JSON.stringify(result.missingEvidence.slice(0,20))},
            ${JSON.stringify(["PHASE7_MAINTENANCE","PHASE8_HISTORY"])})
          on conflict (motorcycle_id,ownership_epoch,calculation_version,identity_format,input_fingerprint)
          where identity_format='health-v9-option-b-1' do nothing returning *`)).rows[0];
        row=inserted??await lookup();
        if(!row)throw Error("Missing canonical winner");
        if(inserted)for(const category of result.categories)await db.execute(sql`
          insert into health_category_results
            (id,snapshot_id,category_id,score,status,confidence,evidence_coverage,positive_factors,
             negative_factors,warnings,missing_evidence,evidence_count)
          values (${randomUUID()},${row.id},${category.id},${category.score},${category.status},
            ${category.confidence},${category.evidenceCoverage},
            ${JSON.stringify(category.positiveFactors.slice(0,10))},${JSON.stringify(category.negativeFactors.slice(0,10))},
            ${JSON.stringify(category.warnings.slice(0,20))},${JSON.stringify(category.missingEvidence.slice(0,20))},
            ${category.evidenceCount})`);
      }
      const categories=(await db.execute(sql`select * from health_category_results
        where snapshot_id=${row.id} order by category_id limit 11`)).rows;
      const expected=[...HEALTH_CATEGORIES];
      if(categories.length!==expected.length||new Set(categories.map((c:any)=>c.category_id)).size!==expected.length||
        categories.some((c:any)=>!expected.includes(c.category_id)))
        throw Object.assign(Error("Health categories incomplete"),{code:"HEALTH_CATEGORIES_INCOMPLETE"});
      const storedInstant = row.calculated_at instanceof Date ? row.calculated_at.getTime() : NaN;
      if (!Number.isFinite(storedInstant)) throw Error("Invalid canonical winner timestamp");
      // The complete eligible winner has already been validated. This branch
      // neither inserts nor changes any snapshot/category/history row.
      if (storedInstant !== scope.instant) return liveHealthEvaluationDto(
        result,scope.bike,scope.instant,capture.context,capture.conditions);
      const loader=await import("../routes/healthIntelligence");
      return loader.healthSnapshotDto(row,categories.map(loader.healthCategoryDto),
        {...capture.context,severeUseConditions:[...capture.conditions]});
    }),
    history:()=>once(["history"],async()=>{
      if(!await authorize())return null;
      const epoch=(await db.execute(sql`select id from motorcycle_ownerships where motorcycle_id=${scope.bike}
        and owner_id=${scope.owner} and status='CURRENT' limit 1`)).rows[0];
      if(!epoch)return {motorcycleId:scope.bike,snapshots:[]};
      const rows=(await db.execute(sql`select * from health_snapshots where motorcycle_id=${scope.bike}
        and ownership_epoch=${epoch.id} order by calculated_at desc,id desc limit 100 for update nowait`)).rows;
      const loader=await import("../routes/healthIntelligence");
      const snapshots=[];
      for(const row of rows) {
        const categories=(await db.execute(sql`select * from health_category_results
          where snapshot_id=${row.id} order by category_id limit 10 for share nowait`)).rows;
        snapshots.push(loader.healthSnapshotDto(row,categories.map(loader.healthCategoryDto)));
      }
      return {motorcycleId:scope.bike,snapshots};
    }),
  });
}