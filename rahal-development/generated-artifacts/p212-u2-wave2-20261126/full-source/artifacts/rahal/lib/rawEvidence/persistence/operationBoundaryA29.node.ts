/** Actual Repository/Store boundary. Plans are private WeakMap envelopes, not
 * caller assertions. Native capability issuance remains explicitly disabled. */
import {createHash} from 'node:crypto';
import {compileMutation28,OPERATION_SUPPORT28} from './mutationCompilerA28.node.ts';
import {loadWriterOperation28,loadedForPlanning28,type ActualRepositoryRead28} from './operationLoaderA28.node.ts';
import {deriveOrdinaryFailurePlan} from './ordinaryFailurePlan.node.ts';
import {ordinaryLogicalImages28} from './logicalAccountingA28.node.ts';
import {accountOrdinaryFailure29} from './accountingA29.node.ts';
import {insist,INVOCATION_FIELDS,JOURNAL_FIELDS,parseInvocationImage,invocationProjectionImage,journalImage,
  type Access,type Writer,type InvocationEvent,type ReductionFacts} from './model.ts';
import type {Tx} from './store.ts';
import {stageDisabledPlan29,type CompiledOperation29} from './operationRegistryA29.node.ts';
export type {CompiledOperation29} from './operationRegistryA29.node.ts';
/** No original opaque Core observation/Native capability issuer is supplied
 * by the retained fixture Authority. Never substitute snapshots/JSON for it. */
export function nativeCoreIssuance29():never{throw new Error('A29_TRUSTED_ACCESS_WRITER_RECOVERY_AND_OBSERVATION_ISSUANCE_DISABLED');}
export const SCHEDULE_RESOLUTION29=Object.freeze(OPERATION_SUPPORT28.map(p=>Object.freeze({
  event:p.event,enabled:false,
  relational:p.event==='INVOCATION_FAILURE_OBSERVED'?'EXACT_SINGLE_JOURNAL_INSERT_WITH_RETAINED_AFTER_PROJECTION':p.blocker,
  missing:p.event==='INVOCATION_FAILURE_OBSERVED'
    ?['FINAL_PHYSICAL_GUARD_CATALOG','TRUSTED_CORE_ISSUER','EXACT_ALL_DIMENSION_ACCOUNTING']
    :[p.blocker,'NATIVE_ORIGINAL_EVIDENCE_BINDING','COMPLETE_RESOURCE_EFFECT_PLAN'],
})));
export function compileAtRepository29(repository:ActualRepositoryRead28,tx:Tx,access:Access,writer:Writer,
  event:InvocationEvent,facts:ReductionFacts,transaction:number):CompiledOperation29{
  const snapshot=loadWriterOperation28(repository,tx,access,writer,String(event.invocation_id));
  const loaded=loadedForPlanning28(snapshot);
  const existing=loaded.history.find(e=>e.event_id===event.event_id);
  if(existing){
    insist(journalImage(existing)===journalImage(event),'A29_CONFLICTING_DUPLICATE_NO_OVERWRITE');
    // Existing identity is read-only, never a new event, projection or release.
    throw new Error('A29_EXACT_REPLAY_READ_ONLY_RECONCILIATION_REQUIRED');
  }
  const raw=compileMutation28(snapshot,event,facts);
  insist(raw.kind!=='UNSUPPORTED','A29_UNSUPPORTED_BEFORE_SQL_WRITE:'+event.event_type);
  const derived=deriveOrdinaryFailurePlan(loaded.prior,event,facts),next=parseInvocationImage(derived.after);
  const accounting=ordinaryLogicalImages28(loaded.prior,event,next);
  const integratedAccounting=accountOrdinaryFailure29(loaded.prior,event,facts);
  // The accepted ordinary lane is ONE Journal INSERT with AFTER projection.
  // A second explicit UPDATE would apply the projection twice. Final physical
  // trigger identity is still unresolved, so no origin is silently allowlisted.
  const insert=raw.statements[0],sql=insert.sql;
  const statements=[Object.freeze({sql,bindings:Object.freeze([...insert.bindings]),expectedChanges:insert.expectedChanges,
    actions:Object.freeze([
      {code:18,table:'invocation_evidence',column:null,database:'main',origin:null},
      ...INVOCATION_FIELDS.filter(k=>loaded.prior[k]!==next[k]).map(column=>({
        code:23,table:'invocations',column,database:'main',origin:'UNBOUND_FINAL_AFTER_TRIGGER',
      })),
    ])})];
  const blockers=['FINAL_PHYSICAL_GUARD_CATALOG','TRUSTED_NATIVE_CORE_ISSUER',...accounting.missing,
    ...integratedAccounting.missing.filter((s):s is string=>typeof s==='string')];
  const digest=createHash('sha256').update(JSON.stringify([transaction,loaded.namespace,loaded.writerEpoch,
    event.event_id,event.invocation_id,statements,integratedAccounting.digest])).digest('hex');
  return stageDisabledPlan29(Object.freeze({transaction,digest,resourceDigest:integratedAccounting.digest,statements:Object.freeze(statements),
    blockers:Object.freeze(blockers),postState:Object.freeze({invocation:invocationProjectionImage(next),event:journalImage(event)})}));
}
