'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const files=['routes/garage','routes/sync','routes/ride','lib/motorcycleIdentity','lib/syncPrimitives','lib/maintenanceCommand','lib/healthEligibility','lib/measurementAdjudication','lib/odometerAuthority','lib/configurationTruth'].map(p=>'artifacts/api-server/src/'+p+'.ts').concat('lib/db/src/schema/rahal.ts');
const bindings=()=>Object.fromEntries(files.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));
const requirements={
 50:['garage/fresh','garage/caller-public','garage/empty-public','garage/generated-private','garage/empty-private','garage/reservation-collision','garage/public-collision','garage/exhaustion'],
 51:['garage/fresh','garage/ownership-conflict','garage/duplicate-parent','garage/ownership-table-absent'],
 52:['garage/fresh','garage/reported-mileage','garage/generated-private','garage/mileage-conflict','garage/hash-conflict','garage/early-replay','garage/late-replay'],
 53:['garage/fresh','garage/other-configuration','garage/configuration-conflict','garage/duplicate-parent','garage/early-replay'],
 54:['garage/fresh','garage/absent-maintenance','garage/duplicate-parent','garage/receipt-free','garage/late-publication-failure','garage/early-replay','garage/late-replay'],
 55:['single','multi','same','null-empty','reason','description','plateNumber','vin','all-fields','prior-high','legacy-receipt'].flatMap(n=>['success','late-failure','replay'].map(s=>'profile/'+n+'/'+s)),
 56:['cursor/sync-mutate','cursor/sync-clear','cursor/raw-ride','cursor/motorcycle-create','cursor/legacy-ride-create'],
};
function validate(r){
 assert(r.input&&r.independentExpected&&r.sourceBindings&&r.observed);
 assert.deepEqual(r.sourceBindings,bindings());
 for(const key of ['expectedResult','expectedWire','expectedGenerated','expectedError'])assert(Object.hasOwn(r,key));
 for(const table of ['motorcyclesTable','motorcycleProfileChangeEventsTable','syncEntitiesTable','syncChangesTable','syncOperationsTable'])assert(Object.hasOwn(r.independentExpected,table));
 for(const[table,rows]of Object.entries(r.observed.state))assert.deepEqual(rows,r.independentExpected[table]??r.input.baseline[table]??[]);
 assert.deepEqual(r.observed.result,r.expectedResult);assert.deepEqual(r.observed.wire,r.expectedWire);
 assert.deepEqual(r.observed.generated,r.expectedGenerated);assert.deepEqual(r.observed.error,r.expectedError);
 assert.equal(r.observed.nativeProofVerified,false);assert.equal(r.observed.committedEffects,'NOT ESTABLISHED');
 for(const row of r.observed.state.syncChangesTable){assert(!Object.hasOwn(row,'cursor'));assert(r.observed.unresolved.some(x=>x.field==='cursor'));}
}
function gate(records){
 return Object.fromEntries(Object.entries(requirements).map(([id,keys])=>{
  const missing=keys.filter(k=>!records[k]),failed=[];
  for(const k of keys)if(records[k])try{validate(records[k]);}catch(e){failed.push({cell:k,error:e.message});}
  // A numeric token is not evidence of native cursor issuance.
  if(id==='56')missing.push('actual PostgreSQL-generated cursor observation unavailable in authorized sandbox');
  return [id,{status:missing.length||failed.length?'BLOCKED — FIXTURE DEFECT':'CLOSED — SANDBOX QUALIFICATION ONLY',missing,failed}];
 }));
}
async function run(){
 const sourceBindings=bindings(),garage=await require('./garage-cases.cjs').run(),profile=await require('./profile-cases.cjs').run(),records={};
 for(const[name,g]of Object.entries({garage,profile}))for(const r of g.trace)records[name+'/'+r.cell]={...r,sourceBindings};
 for(const r of Object.values(records))validate(r);
 const ids=gate(records),controls=[];let controlAssertions=0;
 for(const[id,keys]of Object.entries(requirements)){
  if(id==='56')continue;
  for(const key of keys){const bad={...records};delete bad[key];assert(gate(bad)[id].missing.includes(key));controlAssertions++;controls.push({id,removed:key,rejected:true});}
 }
 for(const[key,r]of Object.entries(records))for(const field of ['sourceBindings','input','independentExpected','expectedResult','expectedWire','expectedGenerated','expectedError']){
  const bad=structuredClone(r);delete bad[field];assert.throws(()=>validate(bad));controlAssertions++;
 }
 for(const r of Object.values(records)){
  const bad=structuredClone(r);bad.observed.generated=['entity-id-substitution'];assert.throws(()=>validate(bad));controlAssertions++;
  if(r.observed.state.motorcyclesTable.length){
   const bad=structuredClone(r);delete bad.observed.state.motorcyclesTable[0].createdAt;assert.throws(()=>validate(bad));controlAssertions++;
  }
  if(r.observed.state.syncEntitiesTable.length){
   const bad=structuredClone(r);bad.observed.state.syncEntitiesTable[0].payload={};assert.throws(()=>validate(bad));controlAssertions++;
  }
 }
 for(const key of requirements[56]){assert.equal(records[key],undefined);controlAssertions++;}
 assert.equal(ids[56].status,'BLOCKED — FIXTURE DEFECT');controlAssertions++;
 assert.deepEqual(bindings(),sourceBindings);controlAssertions++;
 for(const path of Object.keys(require.cache))assert(path.includes('/.qualification/phase4n24/')||path.includes('/typescript/'),'APPLICATION_IMPORT');
 return {status:'BLOCKED — FIXTURE CORRECTION INCOMPLETE',nativeProofVerified:false,newExecutableCells:Object.keys(records).length,assertions:garage.assertions+profile.assertions,controlAssertions,controls,ids,sourceBindings,isolation:'PASS',records};
}
module.exports={run,gate,validate,requirements};
if(require.main===module)run().then(r=>{
 const id=process.argv[2];
 console.log(JSON.stringify(id?{id,...r.ids[id],note:'Per-ID view of the same combined execution; not additive coverage'}:r,null,2));
}).catch(e=>{console.error(e);process.exitCode=1;});
