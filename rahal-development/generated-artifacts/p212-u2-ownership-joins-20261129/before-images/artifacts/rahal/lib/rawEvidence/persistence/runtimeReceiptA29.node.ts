/** Called by the actual retained launcher after traced actors drain. */
import {collectCurrentRuntime28} from './runtimeClosureA28.node.ts';
import {requireRuntimeReceiptPolicy,readRuntimeReceipt,writeRuntimeReceipt} from './runtimeReceiptIO.node.ts';
import type {Policy} from './model.ts';
import {RuntimeObserverBudget} from './runtimeObserverBudget.node.ts';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export function emitRuntimeReceipt29(trace:string,owner:string,output:string,kind:string,approvedPolicy?:Policy){
if(!trace||!owner||!output)throw new Error('A29_RUNTIME_RECEIPT_ARGUMENTS');
if(!['INSPECTION','OWNER_DEATH_RECOVERY'].includes(kind))throw new Error('A30_RUNTIME_RECEIPT_KIND');
const policy=requireRuntimeReceiptPolicy(approvedPolicy);
const budget=RuntimeObserverBudget.family();
try{
const runtime=collectCurrentRuntime28(trace,budget),inspection=readRuntimeReceipt(owner,policy,budget) as Record<string,unknown>;
if(!inspection||typeof inspection!=='object'||Array.isArray(inspection))throw new Error('A29_OWNER_RECEIPT_SHAPE');
if(kind==='OWNER_DEATH_RECOVERY'&&
  (inspection.kind!=='OBSERVED_OWNER_DEATH'||inspection.ownerWaitStatus!==9||inspection.inspectionAccepted!==false))
  throw new Error('A30_OWNER_DEATH_IS_NOT_INSPECTION');
const result={runtime,...(kind==='INSPECTION'?{inspection}:{ownerDeath:inspection}),
  source:kind==='INSPECTION'?'CURRENT_INTEGRATED_OWNER_EXECUTION':'CURRENT_INTEGRATED_OWNER_DEATH_RECOVERY',
  inspectionAccepted:kind==='INSPECTION'&&Boolean(inspection.inspection),
  unresolvedDiagnostic:'POST_TRACE_RECEIPT_COLLECTOR_EXECUTION_OUTSIDE_TRACED_CLOSURE',
  runtimeClosureComplete:false,applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',accounting:{complete:false}};
writeRuntimeReceipt(output,result,policy,budget);
}finally{budget.close();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
const [trace,owner,output,kind='INSPECTION']=process.argv.slice(2);
if(!trace||!owner||!output)throw new Error('A29_RUNTIME_RECEIPT_ARGUMENTS');
if(!['INSPECTION','OWNER_DEATH_RECOVERY'].includes(kind))throw new Error('A30_RUNTIME_RECEIPT_KIND');
// The retained Python launcher supplies no approved finite receipt policy.
// Refuse BEFORE trace/input/output effects; never adopt fixture values.
emitRuntimeReceipt29(trace,owner,output,kind);
}
