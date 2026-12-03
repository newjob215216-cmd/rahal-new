'use strict';
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const garage=fs.readFileSync('artifacts/api-server/src/routes/garage.ts','utf8');
const start=garage.indexOf('       const service = body.initialService'),end=garage.indexOf('      if (inserted.created) await recordSyncChange',start);
const maintenance=fs.readFileSync('artifacts/api-server/src/lib/maintenanceCommand.ts','utf8');
const helper=maintenance.slice(maintenance.indexOf('export async function insertAuthoritativeMaintenanceRecord'),maintenance.indexOf('\n}',maintenance.indexOf('export async function insertAuthoritativeMaintenanceRecord'))+2).replace('export async','async');
assert(start>0&&end>start&&helper.includes('return record'));
const code=ts.transpileModule(helper+'\nasync function execute(ctx){const {body,inserted,tx,t,id,row,receiptId}=ctx;'+garage.slice(start,end)+'}',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
async function execute(i){
 const out={generated:[],historyChecks:[],evidenceInputs:[],writes:[],error:null,committedEffects:'NOT ESTABLISHED'};
 const sandbox=vm.createContext({Date,ResourceValidationError:Error,randomUUID(){out.generated.push(i.uuid);return i.uuid;},assertMonotonicMaintenanceMileage:async(tx,id,mileage,current)=>{out.historyChecks.push({id,mileage,current});if(i.historyError)throw Error('captured history rejection');},assertMaintenanceEvidence:x=>{out.evidenceInputs.push({evidenceTier:x.evidenceTier});return {evidenceTier:'SELF_REPORTED'};}});
 vm.runInContext(code,sandbox);
 const tx={insert(table){return {values(v){
  out.writes.push({table,values:JSON.parse(JSON.stringify(v))});
  return {async returning(){if(i.writeError)throw Error('captured maintenance failure');return [structuredClone(i.returnedRecord)];}};
 }};}};
 try{await sandbox.execute({...structuredClone(i.context),t:{maintenanceRecordsTable:'maintenance_records'},tx});}catch(e){out.error=e.message;}
 return JSON.parse(JSON.stringify(out));
}
module.exports={execute};
