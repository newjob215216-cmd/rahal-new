'use strict';
let assertionCount=0,activeId=null;const assertionTotals={};
const assert=new Proxy(require('node:assert/strict'),{get(target,key){
 const value=target[key];if(typeof value!=='function')return value;
 return (...args)=>{assertionCount++;assertionTotals[activeId]=(assertionTotals[activeId]??0)+1;return value(...args);};
}});
const {validateChildManifest:v}=require('./child-manifest.cjs');
const cases=require('./cases.cjs');
const h=require('./harness.cjs');
let count=0;const totals={};
function check(id,name,run){activeId=id;run();count++;totals[id]=(totals[id]??0)+1;console.log('PASS',id,name);}
function pass(f,i,a,outcome=f.branch){
 const before=JSON.stringify([i,a]);
 assert.deepEqual(v(i,a),{dataClass:'EXPECTED',nativeProofVerified:false,outcome});
 assert.equal(JSON.stringify([i,a]),before,'validator mutated its evidence');
}
const attacks=[
 ['missing operation claim',a=>a.receiptClaim=null],
 ['wrong operation claim hash',a=>a.receiptClaim.requestHash='0'.repeat(64)],
 ['fabricated owner state',a=>a.ownerStateEffect={ownerId:'fake'}],
 ['wrong branch',a=>a.branch='WRONG'],
 ['missing required child',a=>a.child=null],
 ['extra effect',a=>a.extra={table:'motorcycles'}],
 ['wrong callback',a=>a.callback='raw-ride'],
 ['wrong operation',a=>a.operationId='other'],
 ['wrong identity',a=>a.entityId='other'],
 ['wrong owner',a=>a.ownerId='other'],
 ['wrong ownership epoch',a=>a.ownershipEpoch='other'],
 ['wrong clear epoch',a=>a.Y.after.clearEpoch=99],
 ['wrong motorcycle',a=>a.publication.payload.motorcycleId='other'],
 ['wrong mileage',a=>a.mileage.motorcycleWrite={currentMileage:999}],
 ['fabricated receipt',a=>a.receipt.response.entity={id:'fake'}],
 ['fabricated publication',a=>a.publication.payload={id:'fake'}],
 ['fabricated Y',a=>a.Y.after.payload={id:'fake'}],
 ['fabricated generated cursor',a=>a.publication.cursor=99],
 ['fabricated generated clock',a=>a.Y.after.updatedAt='2026-01-01T00:00:00.000Z'],
 ['wrong child operation',a=>a.child.operation='OTHER'],
 ['duplicate effects',a=>a.child=[a.child,a.child]],
 ['native promotion',a=>a.observed=true],
 ['retained promotion',a=>a.dataClass='RETAINED'],
 ['fake transaction',a=>a.transactionId='123:456'],
 ['fake PID',a=>a.pid=55],
 ['domain replaces publication',a=>a.publication=a.child],
 ['publication replaces domain',a=>a.child=a.publication],
 ['receipt replaces domain',a=>a.child=a.receipt],
 ['Y replaces domain',a=>a.child=a.Y],
 ['parent replaces child',a=>a.child={id:'bike',ownerId:'owner'}],
 ['missing receipt',a=>a.receipt=null],
 ['missing Y',a=>a.Y=null],
 ['missing publication',a=>a.publication=null],
 ['fabricated hash',a=>a.receipt.requestHash='0'.repeat(64)],
 ['fabricated valid-looking child',a=>a.child.table='other_table'],
];
for(const f of cases){
 const id=f.id.slice(0,2);
 check(id,f.id+'/positive',()=>pass(f,h.input(f),h.manifest(f)));
 for(const [name,edit]of attacks)check(id,f.id+'/'+name,()=>{
  const i=h.input(f),a=h.manifest(f);edit(a);assert.throws(()=>v(i,a));
 });
 for(const [name,edit,code]of [
  ['wrong parent owner',i=>i.bike.ownerId='other','NOT_FOUND'],
  ['wrong parent identity',i=>i.bike.id='other','NOT_FOUND'],
  ['deleted parent',i=>i.bike.deletedAt='2026-01-01T00:00:00.000Z','NOT_FOUND'],
  ['stale epoch',i=>i.body.clearEpoch=3,'CLEAR_EPOCH_CONFLICT'],
 ]){
  check(id,f.id+'/'+name+'/rollback',()=>{const i=h.input(f);edit(i);assert.deepEqual(v(i,h.rollback(f,code)),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code});});
  check(id,f.id+'/'+name+'/false success',()=>{const i=h.input(f);edit(i);assert.throws(()=>v(i,h.manifest(f)));});
 }
 if(f.branch==='INSERT'){
  check(id,f.id+'/collision rollback',()=>{const i=h.input(f);i.collisionRow={id:'row',motorcycleId:'other'};assert.deepEqual(v(i,h.rollback(f,'ENTITY_ID_CONFLICT')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'ENTITY_ID_CONFLICT'});});
  check(id,f.id+'/collision false success',()=>{const i=h.input(f);i.collisionRow={id:'row',motorcycleId:'other'};assert.throws(()=>v(i,h.manifest(f)));});
 }else{
  for(const [name,edit,code]of [
   ['missing revision',i=>delete i.body.expectedRevision,'REVISION_REQUIRED'],
   ['stale revision',i=>i.body.expectedRevision=1,'REVISION_CONFLICT'],
   ['missing prior Y',i=>i.prior=null,'REVISION_CONFLICT'],
   ['prior deleted',i=>i.prior.deletedAt='2026-01-01T00:00:00.000Z','REVISION_CONFLICT'],
  ])check(id,f.id+'/'+name,()=>{const i=h.input(f);edit(i);assert.deepEqual(v(i,h.rollback(f,code)),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code});});
 }
}
for(const f of cases.filter(f=>f.id==='02-update'||f.id==='02-delete')){
 for(const marker of ['maintenanceRuleKey','maintenanceEventKey','completionOperationId']){
  check('02',f.id+'/immutable '+marker,()=>{
   const i=h.input(f);i.child[marker]='immutable';assert.deepEqual(v(i,h.rollback(f,'PHASE7_MAINTENANCE_IMMUTABLE')),
    {dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'PHASE7_MAINTENANCE_IMMUTABLE'});
  });
 }
}
for(const f of cases.filter(f=>f.id==='02-insert'||f.id==='06-insert')){
 for(const payload of [{verified:true},{verification:'VERIFIED'},{provenance:' workshop_verified '},{component:{verifierId:'forged'}}]){
  for(const location of ['body','data'])check(f.id.slice(0,2),f.id+'/authority '+location+JSON.stringify(payload),()=>{
   const i=h.input(f);Object.assign(location==='body'?i.body:i.body.data,payload);
   assert.deepEqual(v(i,h.rollback(f,'EVIDENCE_AUTHORITY_FORBIDDEN')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'EVIDENCE_AUTHORITY_FORBIDDEN'});
  });
 }
}
const doc=cases.find(f=>f.id==='06-insert');
check('07','consumption positive',()=>pass(doc,h.input(doc),h.manifest(doc)));
for(const [name,edit]of attacks)check('07','attachment/'+name,()=>{const a=h.manifest(doc);edit(a);assert.throws(()=>v(h.input(doc),a));});
for(const [name,edit]of [
 ['no claim',i=>i.claimSelected=null],
 ['wrong owner',i=>i.claimSelected.ownerId='other'],
 ['wrong motorcycle',i=>i.claimSelected.motorcycleId='other'],
 ['wrong path',i=>i.claimSelected.objectPath='/other'],
 ['missing MIME',i=>i.claimSelected.mimeType=null],
 ['empty MIME',i=>i.claimSelected.mimeType=''],
 ['blank MIME',i=>i.claimSelected.mimeType=' \t'],
 ['MIME wrong type',i=>i.claimSelected.mimeType=4],
 ['expiry exact boundary',i=>i.claimSelected.expiresAt=i.captures.claimSelectAt],
 ['expired',i=>i.claimSelected.expiresAt='2026-01-01T00:00:00.000Z'],
 ['consumed status',i=>i.claimSelected.status='CONSUMED'],
 ['consumed timestamp',i=>i.claimSelected.consumedAt='2026-01-01T00:00:00.000Z'],
 ['attachment wrong type',i=>i.body.data.storageKey=17],
]){
 check('07',name+'/rollback',()=>{const i=h.input(doc);edit(i);assert.deepEqual(v(i,h.rollback(doc,'INVALID_SYNC_ENTITY')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'INVALID_SYNC_ENTITY'});});
 check('07',name+'/false success',()=>{const i=h.input(doc);edit(i);assert.throws(()=>v(i,h.manifest(doc)));});
}
for(const [name,race]of [['missing row',null],['already consumed',{...h.claim(),status:'CONSUMED',consumedAt:'2026-10-08T10:00:02.500Z'}]]){
 check('07','conditional consume race/'+name,()=>{const i=h.input(doc),a=h.manifest(doc);i.claimAtConsume=race;a.claim=null;a.claimOutcome='NO_MATCH_AT_UPDATE';pass(doc,i,a);});
 check('07','fabricated consumption/'+name,()=>{const i=h.input(doc);i.claimAtConsume=race;assert.throws(()=>v(i,h.manifest(doc)));});
}
check('07','wrong selected/updated identity rejects',()=>{const i=h.input(doc);i.claimAtConsume.id='fake';assert.throws(()=>v(i,h.manifest(doc)));});
for(const [caseId,field]of [['02-update','receiptUrl'],['05-update','photoUrl']]){
 const f=cases.find(c=>c.id===caseId),id=caseId.slice(0,2);
 function attached(){
  const i=h.input(f),a=h.manifest(f);
  i.body.data[field]='/objects/proof';i.claimSelected=h.claim();i.claimAtConsume=h.claim();
  a.child.after[field]='/objects/proof';a.Y.after.payload[field]='/objects/proof';
  a.publication.payload[field]='/objects/proof';a.receipt.response.entity[field]='/objects/proof';
  a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);
  // Separate literal full consumption witness from the document expected fixture.
  a.claim=h.manifest(doc).claim;a.claimOutcome='CONSUMED';
  return [i,a];
 }
 check(id,'attachment-bearing positive',()=>{const [i,a]=attached();pass(f,i,a);});
 for(const [name,edit]of attacks)check(id,'attachment-bearing/'+name,()=>{const [i,a]=attached();edit(a);assert.throws(()=>v(i,a));});
 check(id,'attachment not reused',()=>{const [i]=attached();i.claimSelected.status='CONSUMED';assert.deepEqual(v(i,h.rollback(f,'INVALID_SYNC_ENTITY')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'INVALID_SYNC_ENTITY'});});
 check(id,'missing claim mutation rejects',()=>{const [i,a]=attached();a.claim=null;assert.throws(()=>v(i,a));});
 check(id,'explicit null attachment skips consumption',()=>{
  const i=h.input(f),a=h.manifest(f);i.body.data[field]=null;a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);pass(f,i,a);
 });
 check(id,'claim race cannot fabricate consumed effect',()=>{const [i,a]=attached();i.claimAtConsume=null;assert.throws(()=>v(i,a));});
}
for(const f of cases.filter(f=>f.branch==='INSERT')){
 const id=f.id.slice(0,2);
 check(id,'indirect classification is joined to child receipt',()=>{
  const i=h.input(f),a=h.manifest(f);i.classification.bikes[0].garageAccessType=null;
  i.classificationResult.after[0].updatedAt='2026-10-08T10:00:01.000Z';
  i.classificationResult.writes=[{id:'bike',before:null,after:'OWNED',updatedAt:'2026-10-08T10:00:01.000Z'}];
  a.classification=[{id:'bike',before:null,after:'OWNED',updatedAt:'2026-10-08T10:00:01.000Z'}];
  pass(f,i,a);
 });
 check(id,'missing indirect classification rejects',()=>{
  const i=h.input(f);i.classification.bikes[0].garageAccessType=null;
  i.classificationResult.after[0].updatedAt='2026-10-08T10:00:01.000Z';
  i.classificationResult.writes=[{id:'bike',before:null,after:'OWNED',updatedAt:'2026-10-08T10:00:01.000Z'}];
  assert.throws(()=>v(i,h.manifest(f)));
 });
 check(id,'deterministic request field order',()=>{
  const i=h.input(f);i.body=Object.fromEntries(Object.entries(i.body).reverse());
  i.body.data=Object.fromEntries(Object.entries(i.body.data).reverse());pass(f,i,h.manifest(f));
 });
 for(const [name,edit]of [
  ['additional body field',i=>i.body.presentation='not silently ignored'],
  ['additional data field',i=>i.body.data.presentation='retained in request identity'],
  ['null vs absent',i=>i.body.deviceId=null],
  ['missing data',i=>delete i.body.data],
  ['wrong request identity type',i=>i.body.entityId=9],
  ['duplicate semantic alias',i=>i.body.data.MotorcycleId='other'],
  ['meaningful payload',i=>i.body.data=JSON.parse('{"name":"changed"}')],
 ])check(id,'canonical identity/'+name,()=>{const i=h.input(f);edit(i);assert.throws(()=>v(i,h.manifest(f)));});
}
const schedule=cases.find(f=>f.id==='01-update');
for(const field of ['mileageInterval','timeIntervalDays','lastCompletedMileage','lastCompletedAt','nextMileage','nextAt','sourceId']){
 check('01','explicit null '+field,()=>{
  const i=h.input(schedule),a=h.manifest(schedule);i.body.data[field]=null;
  a.child.after[field]=null;a.Y.after.payload[field]=null;a.publication.payload[field]=null;a.receipt.response.entity[field]=null;
  a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);pass(schedule,i,a);
 });
}
for(const [caseId,field]of [['01-insert','name'],['02-insert','completedMileage'],['03-insert','liters'],['04-insert','amount'],['05-insert','name'],['06-insert','storageKey']]){
 const f=cases.find(c=>c.id===caseId);
 check(caseId.slice(0,2),'required null rollback '+field,()=>{
  const i=h.input(f);i.body.data[field]=null;
  assert.deepEqual(v(i,h.rollback(f,'STORAGE_CONSTRAINT')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'STORAGE_CONSTRAINT'});
 });
}
for(const f of cases.filter(f=>f.branch==='INSERT')){
 const id=f.id.slice(0,2);
 check(id,'owner state absent inserts default epoch',()=>{
  const i=h.input(f),a=h.manifest(f);i.ownerState=null;i.body.clearEpoch=0;
  a.ownerStateEffect={table:'sync_owner_state',operation:'INSERT',before:null,after:{ownerId:'owner',clearEpoch:0,updatedAt:'2026-10-08T10:00:00.000Z'}};
  a.Y.after.clearEpoch=0;a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);pass(f,i,a);
 });
 check(id,'optional legacy operation hash is retained',()=>{
  const i=h.input(f),a=h.manifest(f);i.operationHashColumn=true;
  a.receipt.operationHash=h.independentHash(i.body);a.receiptClaim.operationHash=h.independentHash(i.body);pass(f,i,a);
 });
 check(id,'missing legacy operation hash rejects',()=>{const i=h.input(f);i.operationHashColumn=true;assert.throws(()=>v(i,h.manifest(f)));});
 check(id,'unrelated PK does not fabricate collision',()=>{const i=h.input(f);i.collisionRow={id:'unrelated',motorcycleId:'other'};pass(f,i,h.manifest(f));});
 for(const [field,code]of [['odometerAuthority','ODOMETER_AUTHORITY_FORBIDDEN'],['measurementAdjudication','MEASUREMENT_ADJUDICATION_FORBIDDEN'],['eligibility','HEALTH_ELIGIBILITY_FORBIDDEN']]){
  check(id,'preclaim authority '+field,()=>{
   const i=h.input(f);i.body.data[field]={approved:true};
   assert.deepEqual(v(i,h.rollback(f,code)),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code});
  });
 }
}
for(const [caseId,field]of [['01-delete','usedSchedules'],['02-delete','referencedMaintenanceRecords']]){
 const f=cases.find(c=>c.id===caseId);
 check(caseId.slice(0,2),'referenced child delete rollback',()=>{
  const i=h.input(f);i.references[field]=['row'];assert.deepEqual(v(i,h.rollback(f,'STORAGE_CONSTRAINT')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'STORAGE_CONSTRAINT'});
 });
}
for(const [type,field]of [['maintenance-record','receiptUrl'],['part','photoUrl'],['document','storageKey']]){
 for(const f of cases.filter(c=>c.type===type)){
  check('07',type+'/'+f.branch+'/attachment coupled',()=>{
   const i=h.input(f),a=h.manifest(f);i.body.data[field]='/objects/proof';i.claimSelected=h.claim();i.claimAtConsume=h.claim();
   if(f.operation!=='delete'){
    a.child.after[field]='/objects/proof';a.Y.after.payload[field]='/objects/proof';
    a.publication.payload[field]='/objects/proof';a.receipt.response.entity[field]='/objects/proof';
   }
   a.claim=h.manifest(doc).claim;a.claimOutcome='CONSUMED';
   a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);pass(f,i,a);
  });
 }
}
check('07','timestamp-only consume race is not successful consumption',()=>{
 const i=h.input(doc),a=h.manifest(doc);i.claimAtConsume.consumedAt='2026-10-08T10:00:02.500Z';a.claim=null;a.claimOutcome='NO_MATCH_AT_UPDATE';pass(doc,i,a);
});
check('07','expiry is not rechecked by the consume update',()=>{
 const i=h.input(doc),a=h.manifest(doc);i.captures.claimConsumeAt='2026-10-10T10:00:00.000Z';i.captures.entityUpdatedAt='2026-10-10T10:00:01.000Z';
 a.claim.after.consumedAt='2026-10-10T10:00:00.000Z';a.Y.after.updatedAt='2026-10-10T10:00:01.000Z';pass(doc,i,a);
});
check('07','source only requires nonblank MIME',()=>{
 const i=h.input(doc),a=h.manifest(doc);i.claimSelected.mimeType='custom/nonstandard';
 i.claimAtConsume.mimeType='custom/nonstandard';a.claim.before.mimeType='custom/nonstandard';a.claim.after.mimeType='custom/nonstandard';pass(doc,i,a);
});
check('07','numeric path follows existing pg text parameter encoding',()=>{
 const i=h.input(doc),a=h.manifest(doc);i.body.data.storageKey=17;i.claimSelected.objectPath='17';i.claimAtConsume.objectPath='17';
 a.child.after.storageKey='17';a.Y.after.payload.storageKey='17';a.publication.payload.storageKey='17';a.receipt.response.entity.storageKey='17';
 a.claim.before.objectPath='17';a.claim.after.objectPath='17';a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);pass(doc,i,a);
});
for(const f of cases.filter(f=>f.branch==='INSERT')){
 const id=f.id.slice(0,2);
 check(id,'separate domain/publication/Y/receipt oracle objects',()=>{
  const a=h.manifest(f),i=h.input(f);
  assert.notEqual(a.child.after,a.publication.payload);assert.notEqual(a.child.after,a.Y.after.payload);
  assert.notEqual(a.publication.payload,a.receipt.response.entity);assert.notEqual(a.Y.after.payload,a.publication.payload);
  const untouched=JSON.stringify([a.publication,a.Y,a.receipt]);
  a.child.after.id='fabricated';
  assert.throws(()=>v(i,a));assert.equal(JSON.stringify([a.publication,a.Y,a.receipt]),untouched);
 });
 check(id,'reformatted JSON text has the same request identity',()=>{
  const i=h.input(f);i.body=JSON.parse(JSON.stringify(i.body,null,2));pass(f,i,h.manifest(f));
 });
 check(id,'numeric-key request objects preserve lexical canonical order',()=>{
  const i=h.input(f),a=h.manifest(f);i.body.extra={'2':'b','10':'a'};
  a.receipt.requestHash=h.independentHash(i.body);a.receiptClaim.requestHash=h.independentHash(i.body);pass(f,i,a);
 });
}
check('07','claim mutation does not mutate other evidence dimensions',()=>{
 const a=h.manifest(doc),snapshot=JSON.stringify([a.child,a.publication,a.Y,a.receipt]);
 a.claim.after.status='COMPLETED';assert.throws(()=>v(h.input(doc),a));
 assert.equal(JSON.stringify([a.child,a.publication,a.Y,a.receipt]),snapshot);
});
for(const f of cases.filter(f=>f.branch==='UPDATE')){
 check(f.id.slice(0,2),'empty ORM update has no committed effects',()=>{
  const i=h.input(f);i.body.data={presentation:'ignored by field projection'};
  assert.deepEqual(v(i,h.rollback(f,'EMPTY_UPDATE')),{dataClass:'EXPECTED',nativeProofVerified:false,outcome:'ROLLBACK',code:'EMPTY_UPDATE'});
 });
}
console.log('COUNTS',JSON.stringify(totals));
console.log('ASSERTIONS',JSON.stringify(assertionTotals));
console.log(`COMPLETE: ${count} Phase 4N.40 checks; ${assertionCount} test assertions; EXPECTED only, no native authority`);
