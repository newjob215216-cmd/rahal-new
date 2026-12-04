/**
 * Test-only lossless receipt interpreter, NOT a population/authorization service.
 * Source predicates: maintenance.ts load; healthProtectedRead.ts; existing access
 * decision function. Missing provenance stays unknown. No repairs or output writes.
 */
import type {Client} from "pg";
import {evaluateHealthAccessDecision} from "../../../lib/healthAccessDecision";

export type Root = {
  id: string; owner_id: string; configuration_id: string | null;
  deleted_at: Date | null; garage_access_type: "OWNED" | "SUBSCRIPTION_ONLY" | null;
  created_at: Date;
};
export type Epoch = {id:string;motorcycle_id:string;owner_id:string;status:string;started_at:Date};
export type Frame = {
  roots: Root[]; epochs: Epoch[]; configurations: {id:string}[];
  owners: {owner_id:string}[];
};
export type Page = {offset:number;rows:Root[]};
export function assemble(expected:number|null,pages:Page[],terminal:boolean) {
  const rows:Root[] = [];
  let contiguous = true;
  for (const page of pages) {
    if(page.offset !== rows.length) contiguous = false;
    rows.push(...page.rows); // Never silently deduplicate or discard an overlap.
  }
  const complete = expected !== null && Number.isSafeInteger(expected) &&
    expected >= 0 && contiguous && terminal && rows.length === expected &&
    new Set(rows.map(r=>r.id)).size === rows.length;
  return {rows,complete,expected,observed:rows.length};
}
export function account(frame:Frame,complete:boolean) {
  const rows = frame.roots.map(root => {
    const reasons:string[] = [];
    const matching = frame.epochs.filter(e=>e.motorcycle_id === root.id);
    const current = matching.filter(e=>e.status === "CURRENT");
    const ownerCount = frame.owners.filter(o=>o.owner_id === root.owner_id).length;
    const configurationCount = frame.configurations.filter(c=>c.id === root.configuration_id).length;
    const history = matching.some(e=>e.status === "HISTORICAL") ? "OBSERVED" : "UNKNOWN";
    if(frame.roots.filter(r=>r.id === root.id).length !== 1) reasons.push("ROOT_CONFLICT");
    if(root.deleted_at) reasons.push("DELETED");
    if(!root.configuration_id || configurationCount === 0) reasons.push("CONFIGURATION_MISSING");
    if(configurationCount > 1) reasons.push("CONFIGURATION_CONFLICT");
    if(current.length === 0) reasons.push("EPOCH_MISSING");
    if(current.length > 1 || current.some(e=>e.owner_id !== root.owner_id ||
        !e.id || !Number.isFinite(new Date(e.started_at).getTime()))) reasons.push("EPOCH_CONFLICT");
    // SQL collection preserves created_at,id ordering; no client-side capacity trim.
    const access = evaluateHealthAccessDecision({
      purchasedGarageSlots:0, subscriptions:[], observedAt:new Date("2026-10-30T00:00:00Z"),
      orderedLiveMotorcycles:frame.roots.filter(r=>r.owner_id === root.owner_id && !r.deleted_at)
        .map(r=>({id:r.id,garageAccessType:r.garage_access_type})),
      motorcycleId:root.id,
    });
    if(!root.deleted_at) {
      if(access.kind !== "OBSERVED_DECISION") reasons.push("ACCESS_UNRESOLVED");
      else if(!access.accessible) reasons.push("ACCESS_DENIED");
    }
    const otherwiseEligible = reasons.length === 0;
    if(ownerCount === 0) reasons.push("OWNER_STATE_MISSING");
    if(ownerCount > 1) reasons.push("OWNER_STATE_CONFLICT");
    // O existence is deliberately not a precondition of otherwiseEligible.
    const principal = reasons[0] ?? "READY_FOR_PROBE";
    return {id:root.id,principal,reasons,otherwiseEligible,ownerCount,
      currentCount:current.length,configurationCount,history};
  });
  const dispositions:Record<string,number> = {};
  for(const row of rows) dispositions[row.principal] = (dispositions[row.principal] ?? 0) + 1;
  return {complete,observedRows:rows.length,
    otherwiseEligible:complete ? rows.filter(r=>r.otherwiseEligible).length : null,
    ownerStateMissing:complete ? rows.filter(r=>r.ownerCount === 0).length : null,
    operationallyAdmitted:null as number|null, // Only actual acknowledged probes may supply this.
    dispositions,rows};
}
export async function collect(client:Client,pageSize:number) {
  if(!Number.isSafeInteger(pageSize) || pageSize < 1) throw Error("Invalid page size");
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const raw = (await client.query("select count(*)::text n from motorcycles")).rows[0].n;
    if(!/^(0|[1-9][0-9]*)$/.test(raw) || !Number.isSafeInteger(Number(raw))) throw Error("Unknown denominator");
    const expected = Number(raw), pages:Page[] = [];
    let offset = 0, terminal = false;
    while(!terminal) {
      const rows = (await client.query(`select id,owner_id,configuration_id,deleted_at,
        garage_access_type,created_at from motorcycles order by created_at,id limit $1 offset $2`,
        [pageSize,offset])).rows as Root[];
      pages.push({offset,rows});offset += rows.length;terminal = rows.length < pageSize;
    }
    const receipt = assemble(expected,pages,terminal);
    const frame:Frame = {roots:receipt.rows,
      epochs:(await client.query(`select id,motorcycle_id,owner_id,status,started_at
        from motorcycle_ownerships order by motorcycle_id,started_at,id`)).rows,
      configurations:(await client.query("select id from motorcycle_configurations order by id")).rows,
      owners:(await client.query("select owner_id from sync_owner_state order by owner_id")).rows};
    await client.query("COMMIT");
    return {receipt,frame,accounting:account(frame,receipt.complete),pageCount:pages.length};
  } catch(error) {await client.query("ROLLBACK");throw error;}
}
