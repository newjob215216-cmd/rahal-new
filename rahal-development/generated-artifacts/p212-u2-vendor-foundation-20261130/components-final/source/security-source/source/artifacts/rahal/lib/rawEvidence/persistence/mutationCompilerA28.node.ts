/** Exact pure SQL compilation, deliberately not an execution/grant endpoint. */
import { createHash } from 'node:crypto';
import { freezeData } from '../serialization.ts';
import { EVENT_MUTATION_SCHEDULES,FK_STATEMENT_ORDER } from './operationalMutationContract.node.ts';
import { deriveOrdinaryFailurePlan } from './ordinaryFailurePlan.node.ts';
import { loadedForPlanning28,type LoadedOperation28 } from './operationLoaderA28.node.ts';
import { ordinaryLogicalImages28 } from './logicalAccountingA28.node.ts';
import { insist,INVOCATION_FIELDS,JOURNAL_FIELDS,parseInvocationImage,type InvocationEvent,type ReductionFacts } from './model.ts';
export const OPERATION_SUPPORT28=freezeData(EVENT_MUTATION_SCHEDULES.map(schedule=>({
  event:schedule.event,
  compiler:schedule.event==='INVOCATION_FAILURE_OBSERVED'?'EXACT_ORDINARY_FAILURE_LANE':'UNSUPPORTED_EXACT_RELATIONAL_PLAN',
  enabled:false,blocker:schedule.event==='INVOCATION_FAILURE_OBSERVED'
    ?'NATIVE_HOST_FINAL_CATALOG_AND_COMPLETE_ACCOUNTING_REQUIRED':schedule.blocker,
  acceptedSchedule:schedule,foreignKeys:FK_STATEMENT_ORDER.filter(f=>f.changedEvents.includes(schedule.event)),
})));
export function compileMutation28(snapshot:LoadedOperation28,event:InvocationEvent,facts:ReductionFacts){
  const contract=OPERATION_SUPPORT28.find(s=>s.event===event.event_type);
  insist(contract,'A28_UNKNOWN_EVENT');
  if(contract.compiler!=='EXACT_ORDINARY_FAILURE_LANE')return freezeData({
    kind:'UNSUPPORTED' as const,event:event.event_type,reason:contract.blocker,
    beforeFirstSqlWrite:true,statements:[],executable:false as const,
  });
  const loaded=loadedForPlanning28(snapshot);
  insist(facts.incarnation===loaded.incarnation,'A28_INCARCATION_MISMATCH');
  const derivation=deriveOrdinaryFailurePlan(loaded.prior,event,facts),next=parseInvocationImage(derivation.after);
  const accounting=ordinaryLogicalImages28(loaded.prior,event,next);
  // Explicit columns/predicates/order, never SELECT * or an UPDATE allowlist.
  // The native host must independently reproduce this plan and verify real
  // observation/capabilities; facts passed to this pure function are NOT proof.
  const insert=`INSERT INTO invocation_evidence(${JOURNAL_FIELDS.join(',')}) VALUES(${JOURNAL_FIELDS.map(()=>'?').join(',')})`;
  const mutable=INVOCATION_FIELDS.filter(k=>loaded.prior[k]!==next[k]);
  const update=`UPDATE invocations SET ${mutable.map(k=>k+'=?').join(',')} WHERE id=? AND head_event_no=? AND head_event_id=? AND original_writer_epoch=?`;
  const statements=[
    {ordinal:0,sql:insert,bindings:JOURNAL_FIELDS.map(k=>event[k]),expectedChanges:1,
      effect:'APPEND_EXACT_ORIGINAL_INVOCATION_EVENT',fk:'Journal deferred I edge; actual I already exists'},
    {ordinal:1,sql:update,bindings:[...mutable.map(k=>next[k]),loaded.prior.id,loaded.prior.head_event_no,
      loaded.prior.head_event_id,loaded.prior.original_writer_epoch],expectedChanges:1,effect:'EXACT_LEDGER_PROJECTION',
      fk:'Head Journal INSERT must precede immediate Ledger head reference'},
  ];
  // Operational AFTER projection and explicit host projection are mutually
  // exclusive mechanisms. No plan chooses between them while final T/O is open.
  const physicalMechanism='UNBOUND_EXPLICIT_UPDATE_VS_OPERATIONAL_AFTER_GUARD';
  const digest=createHash('sha256').update(JSON.stringify([loaded.namespace,loaded.writerEpoch,event.event_id,statements,accounting.digest])).digest('hex');
  return freezeData({kind:'COMPILED_NOT_AUTHORIZED' as const,event:event.event_type,planDigest:digest,statements,
    exactPrior:derivation.before,exactAfter:derivation.after,physicalMechanism,accounting,
    requiredCapabilities:['ACTUAL_ACCESS_WRITE','ORIGINAL_WRITER_EPOCH','CURRENT_NATIVE_TRANSACTION'],
    readSet:['actual scope/session/stream/ride','actual complete Invocation and Journal head','actual candidate/owner/record custody'],
    retry:'LOOKUP_EXACT_ORIGINAL_EVENT_READ_ONLY_NO_RESOURCE_EFFECT',
    conflictingDuplicate:'REFUSE_NO_OVERWRITE',rollback:'ROLLBACK_ALL_EFFECTS_KEEP_HOLDS_UNTIL_PROVEN',
    ambiguousCommit:'EXPIRE_CONTEXT_QUARANTINE_FRESH_ORIGINAL_IDENTITY_INSPECTION',
    postState:'Exact Journal identity/image and complete 42-field Ledger; all other owners unchanged',
    executable:false as const,blockers:[physicalMechanism,...accounting.missing,'PRIVATE_NATIVE_HOST_BINDING'],
  });
}
/** Compiler success never executes SQL while physical guard/accounting is unbound. */
export function executeMutation28():never{throw new Error('A28_MUTATION_EXECUTION_DISABLED_BEFORE_FIRST_WRITE');}
