/** Actual scoped reads for the native host/planner. A snapshot is read evidence,
 * NOT a native grant, persisted-state assertion or permission to execute SQL. */
import { insist,scopeKey,rideKey,type Access,type Writer,type InvocationProjection,type InvocationEvent,type PermitFacts,type RecordFacts } from './model.ts';
import type { Tx,Store } from './store.ts';
/** Private host's read port, not an authentication interface. The real
 * Repository structurally implements it. A substituted JS port can produce
 * only untrusted pure planning input: native authority independently reloads
 * actual persisted state and never accepts this snapshot as a grant. */
export interface ActualRepositoryRead28 {
  readonly namespaces:{checkWriter(tx:Tx,access:Access,writer:Writer):void};
  readonly store:Pick<Store,'policy'|'incarnation'>;
  loadInvocation(tx:Tx,id:string):InvocationProjection|undefined;
  loadJournal(tx:Tx,id:string):readonly InvocationEvent[];
  loadPermit(tx:Tx,id:string):PermitFacts|undefined;
  loadRecordFacts(tx:Tx,access:Access,id:string,action:'WRITE'):RecordFacts|undefined;
}
type Loaded=Readonly<{
  prior:InvocationProjection;history:readonly InvocationEvent[];
  permits:ReadonlyMap<string,PermitFacts>;records:ReadonlyMap<string,RecordFacts>;
  incarnation:string;transaction:Tx;namespace:string;writerEpoch:number;
}>;
const snapshots=new WeakMap<object,Loaded>();
export type LoadedOperation28=Readonly<{kind:'AUTHORITATIVE_READ_SNAPSHOT_NOT_A_GRANT'}>;
export function loadWriterOperation28(repository:ActualRepositoryRead28,tx:Tx,access:Access,writer:Writer,id:string):LoadedOperation28{
  repository.namespaces.checkWriter(tx,access,writer);
  const prior=repository.loadInvocation(tx,id);insist(prior,'A28_INVOCATION_NOT_RETAINED');
  insist(prior.scope_key===scopeKey(access.scope)&&prior.session_id===writer.lease.acquisitionSessionId
    &&prior.stream_id===writer.lease.streamId&&prior.original_writer_epoch===writer.epoch,'A28_ORIGINAL_WRITER_MISMATCH');
  const ride=tx.get('SELECT key,next_ordinal FROM rides WHERE key=?',rideKey(access.scope));
  insist(ride&&ride.key===rideKey(access.scope)&&Number.isSafeInteger(ride.next_ordinal)&&ride.next_ordinal>0,'A28_RIDE_NOT_AUTHORITATIVE');
  const count=tx.get('SELECT COUNT(*) AS n FROM invocation_evidence WHERE invocation_id=?',id);
  insist(count&&Number.isSafeInteger(count.n)&&count.n>=1&&count.n<=8192
    &&count.n<=repository.store.policy.maxMetadataRows,'A28_HISTORY_BOUND');
  const history=repository.loadJournal(tx,id);
  insist(history.length===count.n&&history.at(-1)?.event_id===prior.head_event_id
    &&history.at(-1)?.event_no===prior.head_event_no,'A28_HISTORY_HEAD_MISMATCH');
  const permits=new Map<string,PermitFacts>(),records=new Map<string,RecordFacts>();
  for(const field of ['canonical_permit_id','comparison_permit_id','attempt_permit_id']){
    const value=prior[field as keyof InvocationProjection];if(value===undefined||value===null)continue;
    insist(typeof value==='string','A28_PERMIT_ID_TYPE');
    const permit=repository.loadPermit(tx,value);insist(permit,'A28_REQUIRED_PERMIT_MISSING');permits.set(value,permit);
  }
  for(const field of ['candidate_record_id','canonical_record_id','discovered_record_id']){
    const value=prior[field as keyof InvocationProjection];if(value===undefined||value===null)continue;
    insist(typeof value==='string','A28_RECORD_ID_TYPE');
    const record=repository.loadRecordFacts(tx,access,value,'WRITE');insist(record,'A28_REQUIRED_RECORD_OR_CUSTODY_MISSING');
    // A purged record is a retained historical fact, NEVER reconstructed bytes.
    records.set(value,record);
  }
  const snapshot=Object.freeze({kind:'AUTHORITATIVE_READ_SNAPSHOT_NOT_A_GRANT' as const});
  snapshots.set(snapshot,Object.freeze({prior,history,permits,records,incarnation:repository.store.incarnation,
    transaction:tx,namespace:scopeKey(access.scope),writerEpoch:writer.epoch}));
  return snapshot;
}
export function loadedForPlanning28(snapshot:LoadedOperation28):Loaded{
  const state=snapshots.get(snapshot);insist(state,'A28_UNISSUED_LOADER_SNAPSHOT');return state;
}
export function requireOriginalBytes28(snapshot:LoadedOperation28,id:string):Uint8Array{
  const row=loadedForPlanning28(snapshot).records.get(id);
  insist(row&&row.bytes instanceof Uint8Array&&!row.purged,'A28_ORIGINAL_BYTES_OR_CUSTODY_NOT_RETAINED');
  return row.bytes.slice(); // bounded by the actual repository loader policy
}
export function loadRecoveryOperation28():never{
  throw new Error('A28_NATIVE_RECOVERY_BARRIER_AND_ACTUAL_CUSTODY_BINDING_REQUIRED');
}
