/** Private Worker-side native row stream; not an application DB opener.
 * The native extension is same-engine, not a second SQLite implementation. */
import { createHash } from 'node:crypto';
import { insist } from './model.ts';
import { BoundedV2PhysicalObservation } from './boundedObservation.node.ts';
import { compareBoundedV2 } from './boundedComparator.node.ts';
import { requireA22MemoryAdmission } from './inspectionMemory.node.ts';
import { requireDiskReservation35 } from './resourceProofA34.node.ts';
import { U2_CATALOG_PHASE28,assertU2Phase28 } from './catalogPhaseA28.node.ts';
import { constructA22Observation } from './catalogBinary.node.ts';
import { CATALOG_BOUNDS28 } from './inspectionLimitsA33.node.ts';
import { withInspectionCleanup } from './inspectionCleanup.node.ts';
export { CATALOG_BOUNDS28 } from './inspectionLimitsA33.node.ts';
const nativeWire28=new WeakMap<BoundedV2PhysicalObservation,Uint8Array>();
export interface RowStatement28 {get():Record<string,unknown>|undefined;close():void}
export interface PrivateRowReader28 {prepare(sql:string):RowStatement28}
const scalar=(db:PrivateRowReader28,sql:string)=>{
  const statement=db.prepare(sql);
  return withInspectionCleanup(()=>{
    const row=statement.get();
    insist(row&&Object.keys(row).length===1&&Object.hasOwn(row,'v'),'A28_SCALAR_SHAPE');
    return row.v;
  },()=>statement.close());
};
/** Bounded binary path for an already-owned private Scratch worker. Raw reader
 * possession is NOT authority, source ownership, or maximum-live admission.
 * Caller must close its transaction/connection before native Guardian release. */
export function acquirePrivateRowBody28(db:PrivateRowReader28){
  assertU2Phase28(U2_CATALOG_PHASE28);
  insist(scalar(db,'SELECT a421_catalog_profile() AS v')===1,
    'A421_READONLY_MAIN_AND_ZERO_ATTACH_REQUIRED');
  let completed=false;
  return withInspectionCleanup(()=>{
  insist(scalar(db,'SELECT a28_catalog_begin() AS v')===CATALOG_BOUNDS28.rowBytes,'A28_NATIVE_PROFILE');
  // One fixed arena, no collection of rows and no .all(). Native limits apply
  // before JS receives each row; this alone is NOT global engine heap proof.
  const arena=Buffer.allocUnsafeSlow(CATALOG_BOUNDS28.bodyBytes+32),hash=createHash('sha256');
  let at=32,frames=0;
  for(;;){
    const chunk=scalar(db,'SELECT a28_catalog_next() AS v');
    if(chunk===null)break;
    insist(chunk instanceof Uint8Array&&chunk.length>0&&chunk.length<=CATALOG_BOUNDS28.rowBytes
      &&++frames<=CATALOG_BOUNDS28.frames&&chunk.length<=arena.length-at,'A28_NATIVE_FRAME_BOUND');
    arena.set(chunk,at);at+=chunk.length;hash.update(chunk);
  }
  const finished=scalar(db,'SELECT a28_catalog_finish() AS v');
  insist(typeof finished==='string'&&finished.length<=256,'A28_NATIVE_FINISH_BOUND');
  const receipt=JSON.parse(finished) as Record<string,unknown>;
  insist(Object.keys(receipt).sort().join(',')==='abi,bodyBytes,cells,projections,rows,sha256'
    &&receipt.abi==='RAHAL28/ROW-BODY/1'&&receipt.bodyBytes===at-32&&receipt.projections===86
    &&Number.isSafeInteger(receipt.rows)&&Number(receipt.rows)<=CATALOG_BOUNDS28.rows
    &&Number(receipt.rows)>0&&Number.isSafeInteger(receipt.cells)
    &&Number(receipt.cells)>=Number(receipt.rows)&&Number(receipt.cells)<=Number(receipt.rows)*8
    &&frames===Number(receipt.rows)+CATALOG_BOUNDS28.projections
    &&receipt.sha256===hash.digest('hex'),'A28_NATIVE_RECEIPT');
  arena.write('RAHAL22\0',0,'binary');arena.writeUInt32BE(1,8);arena.writeUInt32BE(86,12);
  arena.writeBigUInt64BE(BigInt(at),16);arena.writeBigUInt64BE(BigInt(Number(receipt.rows)),24);
  const bytes=arena.subarray(0,at),digest=createHash('sha256').update(bytes).digest('hex');
  const sink=BoundedV2PhysicalObservation.receiver(bytes.length,digest,CATALOG_BOUNDS28.bodyBytes+32);
  sink.write(bytes);const observation=sink.end();nativeWire28.set(observation,bytes);
  // Exact definitions, generated expressions/CHECKs, index order/partial SQL,
  // FKs/actions and SQL timing all compare against retained static contracts.
  const comparison=compareBoundedV2(observation,'U2_PRE_ENFORCEMENT');
  insist(comparison.status==='BASELINE_MATCH','A28_PHYSICAL_CATALOG_INCOMPATIBLE');
  const result=Object.freeze({observation,comparison,phase:U2_CATALOG_PHASE28,receipt,
    memoryAdmission:'UNPROVED' as const,applicationAdmission:'CLOSED' as const});
  completed=true;
  return result;
  // Private one-shot Reader teardown, not connection/lease/provider release.
  // Arm before begin(): even get()/statement.close() can throw after effects.
  // Only successful validation selects normal cleanup; every other exit aborts.
  },()=>insist(scalar(db,`SELECT a28_catalog_cleanup(${completed?0:1}) AS v`)===1,
    'A28_NATIVE_CLEANUP'));
}
/** Structural graph remains refused by the protected maximum-live guard.
 * Never turn the binary reader's successful bounded rows into heap admission. */
export function acquireCompletePhysicalObservation28(db:PrivateRowReader28,memoryBudget:number){
  requireA22MemoryAdmission(memoryBudget);
  requireDiskReservation35();
  const bounded=acquirePrivateRowBody28(db);
  const wire=nativeWire28.get(bounded.observation);insist(wire,'A28_NATIVE_WIRE_OWNERSHIP');
  return constructA22Observation(wire,CATALOG_BOUNDS28.bodyBytes+32,memoryBudget);
}
/** Sealed Worker bundle transport only, not an application credential. */
export function acquirePrivateRowWire28(db:PrivateRowReader28):Uint8Array{
  const acquired=acquirePrivateRowBody28(db),wire=nativeWire28.get(acquired.observation);
  insist(wire,'A28_NATIVE_WIRE_OWNERSHIP');return wire;
}
