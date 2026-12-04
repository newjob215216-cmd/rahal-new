import {createHash} from 'node:crypto';
import {ACCOUNTING_DIMENSIONS28,ordinaryLogicalImages28} from './logicalAccountingA28.node.ts';
import {deriveOrdinaryFailurePlan} from './ordinaryFailurePlan.node.ts';
import {parseInvocationImage,type InvocationProjection,type InvocationEvent,type ReductionFacts} from './model.ts';
export function accountOrdinaryFailure29(prior:InvocationProjection,event:InvocationEvent,facts:ReductionFacts){
  const derived=deriveOrdinaryFailurePlan(prior,event,facts),next=parseInvocationImage(derived.after);
  const images=ordinaryLogicalImages28(prior,event,next);
  const unchanged=new Set(['canonical_payloads','record_fields','permit_replacement','prepare_ride',
    'publication_receipts','D8_nonowner','duplicate_retry','survivor_reserves','close_finalization']);
  const blockers:Partial<Record<typeof ACCOUNTING_DIMENSIONS28[number],string>>={
    generated_values:'EXACT_SQL_GENERATED_IMAGE_AND_INDEX_CHARGE_UNBOUND',
    full_index_entries:'FULL_AND_PK_INDEX_CANONICAL_ENTRY_COST_UNBOUND',
    partial_index_entries:'ACTUAL_OLD_NEW_PREDICATES_AND_EXACT_ENTRY_ENCODING_REQUIRED',
    ambiguous_commit:'CONSERVATIVE_ORIGINAL_OBLIGATIONS_NO_RELEASE_UNTIL_RECONCILED',
    transient_buffers:'WHOLE_ENGINE_NATIVE_WORKER_SUPERVISOR_MAXIMUM_LIVE_UNPROVED',
  };
  const dimensions=ACCOUNTING_DIMENSIONS28.map(dimension=>{
    if(unchanged.has(dimension))return {dimension,state:'EXACT_UNCHANGED_FOR_THIS_LANE',
      delta:'0',proof:'Accepted reference-free zero-grant ordinary failure; no Record/Permit/Ride/publication/lifecycle mutation'};
    if(dimension==='journal_images')return {dimension,state:'EXACT_LOGICAL',
      delta:String(images.journalStoredBytes),chargeBytes:derived.resources.journalBodyBytes,
      eventHoldDelta:-1,byteHoldDelta:-derived.resources.journalBodyBytes,proof:'Canonical 47-field Journal and approved masked charge image; exact once only'};
    if(dimension==='invocation_replacement')return {dimension,state:'EXACT_LOGICAL',
      delta:String(images.ledgerReplacementDelta),proof:'Canonical 42-field before/after replacement; not immutable Journal growth'};
    if(dimension==='projection_application')return {dimension,state:'EXACT_SINGLE_APPLICATION',
      proof:'One Journal INSERT plus accepted AFTER projection; no second explicit UPDATE'};
    return {dimension,state:'BLOCKED',blocker:blockers[dimension]??'EXACT_ACCOUNTING_RELATIONSHIP_REQUIRED'};
  });
  const digest=createHash('sha256').update(JSON.stringify([images.digest,dimensions])).digest('hex');
  return Object.freeze({dimensions:Object.freeze(dimensions),digest,complete:false as const,
    capacityStatus:'NOT_RESERVED' as const,releaseAuthorized:false as const,
    missing:dimensions.filter(d=>d.state==='BLOCKED').map(d=>d.blocker)});
}
