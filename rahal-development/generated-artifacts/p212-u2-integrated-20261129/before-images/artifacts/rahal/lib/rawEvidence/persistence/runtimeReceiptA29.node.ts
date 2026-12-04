/** Called by the actual retained launcher after traced actors drain. */
import {readFileSync,writeFileSync} from 'node:fs';
import {collectCurrentRuntime28} from './runtimeClosureA28.node.ts';
const [trace,owner,output,kind='INSPECTION']=process.argv.slice(2);
if(!trace||!owner||!output)throw new Error('A29_RUNTIME_RECEIPT_ARGUMENTS');
if(!['INSPECTION','OWNER_DEATH_RECOVERY'].includes(kind))throw new Error('A30_RUNTIME_RECEIPT_KIND');
const runtime=collectCurrentRuntime28(trace),inspection=JSON.parse(readFileSync(owner,'utf8'));
if(kind==='OWNER_DEATH_RECOVERY'&&
  (inspection.kind!=='OBSERVED_OWNER_DEATH'||inspection.ownerWaitStatus!==9||inspection.inspectionAccepted!==false))
  throw new Error('A30_OWNER_DEATH_IS_NOT_INSPECTION');
const result={runtime,...(kind==='INSPECTION'?{inspection}:{ownerDeath:inspection}),
  source:kind==='INSPECTION'?'CURRENT_INTEGRATED_OWNER_EXECUTION':'CURRENT_INTEGRATED_OWNER_DEATH_RECOVERY',
  inspectionAccepted:kind==='INSPECTION'&&Boolean(inspection.inspection),
  unresolvedDiagnostic:'POST_TRACE_RECEIPT_COLLECTOR_EXECUTION_OUTSIDE_TRACED_CLOSURE',
  runtimeClosureComplete:false,applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',accounting:{complete:false}};
writeFileSync(output,JSON.stringify(result,(_,v)=>typeof v==='bigint'?String(v):v)+'\n',{flag:'wx',mode:0o600});
