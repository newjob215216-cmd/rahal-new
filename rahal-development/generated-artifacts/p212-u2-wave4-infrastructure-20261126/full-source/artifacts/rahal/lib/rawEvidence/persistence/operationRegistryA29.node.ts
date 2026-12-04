/** Internal disabled-plan storage; never an authority or grant issuer. */
import {insist} from './model.ts';
import type {Binding} from './store.ts';
export type CompiledOperation29=Readonly<{kind:'PRIVATE_OPERATION_29'}>;
export type PrivatePlan29=Readonly<{transaction:number;digest:string;resourceDigest:string;
  statements:readonly Readonly<{sql:string;bindings:readonly Binding[];expectedChanges:number;actions:readonly unknown[]}>[];
  blockers:readonly string[];postState:Readonly<{invocation:string;event:string}>}>;
const plans=new WeakMap<object,PrivatePlan29>();
export function stageDisabledPlan29(plan:PrivatePlan29):CompiledOperation29{
  const token=Object.freeze({kind:'PRIVATE_OPERATION_29' as const});
  // Registration cannot grant authority, even to an importing JS caller.
  plans.set(token,Object.freeze({...plan,blockers:Object.freeze([...new Set([...plan.blockers,
    'TRUSTED_NATIVE_CORE_ISSUER','APPLICATION_ADMISSION_CLOSED'])])}));
  return token;
}
export function operationForPrivateHost29(token:CompiledOperation29):PrivatePlan29{
  const plan=plans.get(token);insist(plan,'A29_FORGED_OPERATION_ENVELOPE');
  insist(plan.blockers.length===0,'A29_OPERATION_PREREQUISITES_INCOMPLETE:'+plan.blockers.join(','));
  return plan;
}
