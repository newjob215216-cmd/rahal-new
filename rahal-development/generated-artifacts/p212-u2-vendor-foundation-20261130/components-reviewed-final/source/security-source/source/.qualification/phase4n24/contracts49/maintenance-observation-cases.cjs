'use strict';
const assert=require('node:assert/strict'),{execute}=require('./source-maintenance.cjs');
function vector(name){
 const record={id:'55555555-5555-4555-8555-555555555555',motorcycleId:'bike',completedMileage:12,completedAt:'2026-01-01T00:00:00.000Z',verification:'owner_recorded',provenance:'SELF_REPORTED',workshopId:null,providerName:'3',partsUsed:null,notes:'false',maintenanceRuleId:null,maintenanceRuleKey:null,maintenanceEventKey:null,performedWork:'inspection',completionOperationId:'motorcycle-create:op:initial-service',calculationMetadata:null,evidenceTier:'SELF_REPORTED',receiptDate:null,invoiceFingerprint:null,ocrEvidence:null};
 const i={context:{body:{currentMileage:12,initialService:{completedAt:'2026-01-01',completedMileage:11.6,performedWork:'  inspection  ',providerName:3,notes:false}},inserted:{created:true},id:'bike',row:{id:'bike',currentMileage:'12.000'},receiptId:'motorcycle-create:op'},uuid:'55555555-5555-4555-8555-555555555555',historyError:false,writeError:false,returnedRecord:{...record,createdAt:'2026-01-01T01:00:00.000Z'}};
 const a={generated:['55555555-5555-4555-8555-555555555555'],historyChecks:[{id:'bike',mileage:12,current:12}],evidenceInputs:[{evidenceTier:'SELF_REPORTED'}],writes:[{table:'maintenance_records',values:record}],error:null,committedEffects:'NOT ESTABLISHED'};
 if(name==='absence'||name==='duplicate'){if(name==='absence')delete i.context.body.initialService;else i.context.inserted.created=false;a.generated=[];a.historyChecks=[];a.evidenceInputs=[];a.writes=[];}
 if(name==='receipt-free'){i.context.receiptId=null;a.writes[0].values.completionOperationId=null;}
 if(name==='invalid'){i.context.body.initialService.performedWork=' ';a.generated=[];a.historyChecks=[];a.evidenceInputs=[];a.writes=[];a.error='initialService requires completedAt and performedWork';}
 if(name==='history-rejection'){i.historyError=true;a.generated=[];a.evidenceInputs=[];a.writes=[];a.error='captured history rejection';}
 if(name==='late-failure'){i.writeError=true;a.error='captured maintenance failure';}
 return {i,a};
}
async function run(){
 const trace=[];let assertions=0;
 for(const name of ['create','absence','duplicate','receipt-free','invalid','history-rejection','late-failure']){
  const {i,a}=vector(name),observed=await execute(i);assert.deepEqual(observed,a);assertions++;
  for(const key of ['generated','historyChecks','writes','error','committedEffects']){const bad=structuredClone(a);bad[key]='fabricated';assert.notDeepEqual(observed,bad);assertions++;}
  trace.push({cell:name,id:'54',source:'garage.ts:403–421 + maintenanceCommand.ts:87–134',input:i,independentExpected:a,observed});
 }
 return {newCells:trace.length,assertions,trace,nativeProofVerified:false,closure:false};
}
module.exports={run};
