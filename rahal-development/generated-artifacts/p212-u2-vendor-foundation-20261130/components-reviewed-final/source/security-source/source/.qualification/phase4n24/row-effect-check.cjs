// Independent literal row oracle. Does not import contract builders or key helpers.
const assert=require('node:assert/strict');
const {validateRowEffect:validate,validateRowEffectSet:validateSet}=require('./domain-effects.cjs');
let checks=0;
const now='2026-10-07T12:00:00.000Z',hash='a'.repeat(64);
const scope={ownerId:'owner-A',motorcycleId:'bike-A',ownershipEpoch:'epoch-A',operationId:'op-A',requestHash:hash,clearEpoch:4,now};
const cases=[];
function add(callback,effectType,resource,id,before,input,after,operation='INSERT',scenario='FRESH'){
  const expected={dataClass:'EXPECTED',observed:false,callback,effectType,scenario,context:{...scope},before,input};
  const candidate={dataClass:'EXPECTED',observed:false,callback,effectType,resource,expectedOperation:operation,
    identityRelation:{motorcycleId:'bike-A',entityId:id},ownershipRelation:{ownerId:'owner-A',ownershipEpoch:'epoch-A'},
    expectedMutation:{before,after},expectedNonMutation:['Health','unlisted-resources']};
  cases.push({expected,candidate});
}
const bike={id:'bike-A',ownerId:'owner-A',currentMileage:100,revision:2};
const ride={id:'ride-A',motorcycleId:'bike-A',clientRequestId:'ride-A',startedAt:now,endedAt:now,distanceKm:12,durationSeconds:20,syncStatus:'synced'};
const session={clientRideId:'ride-A',ownerId:'owner-A',motorcycleId:'bike-A',state:'STOPPING',startedAt:now,
  distanceKm:12,durationSeconds:20,stoppedAt:now,discardAt:null,deletedAt:null,purgeAt:null,updatedAt:now};
add('motorcycle-create','motorcycle','motorcycles','bike-A',null,
  {id:'bike-A',suppliedId:'bike-A',rahalMotorcycleId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',configurationId:'config-A',initialMileage:100,revision:1},
  {id:'bike-A',ownerId:'owner-A',rahalMotorcycleId:'RAHAL-MC-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',configurationId:'config-A',identityType:'CATALOG',currentMileage:100,revision:1});
add('motorcycle-create','ownership','motorcycle_ownerships','epoch-A',null,{},
  {id:'epoch-A',motorcycleId:'bike-A',ownerId:'owner-A',status:'CURRENT'});
add('motorcycle-create','initial-mileage','motorcycle_mileage_events','event-A',null,
  {id:'event-A',mileage:100,recordedAt:now,operationHash:hash},
  {id:'event-A',motorcycleId:'bike-A',ownerId:'owner-A',mileage:'100.0',source:'INITIAL_OWNER_REPORTED',provenance:'OWNER_REPORTED',
    operationId:'motorcycle-create-mileage:bike-A',operationHash:hash,recordedAt:now});
add('motorcycle-create','knowledge-profile','motorcycle_knowledge_profiles','profile-A',null,
  {id:'profile-A',configurationId:'config-A'},{id:'profile-A',configurationId:'config-A',status:'PENDING'});
add('motorcycle-create','initial-service','maintenance_records','service-A',null,
  {id:'service-A',completedMileage:100.4,completedAt:now,performedWork:' Oil change ',providerName:null,notes:null},
  {id:'service-A',motorcycleId:'bike-A',completedMileage:100,completedAt:now,performedWork:'Oil change',providerName:null,notes:null,
    evidenceTier:'SELF_REPORTED',verification:'owner_recorded',provenance:'SELF_REPORTED',completionOperationId:'motorcycle-create:op-A:initial-service'});
for(const cb of ['legacy-ride-create','sync-mutate']){
  add(cb,'ride','rides','ride-A',null,{prepared:ride},ride);
  add(cb,'mileage','motorcycles','bike-A',bike,{ride,previousRide:null},
    {id:'bike-A',ownerId:'owner-A',currentMileage:112,revision:3},'UPDATE');
  add(cb,'ride','rides','ride-A',ride,{prepared:ride},ride,'NONE','DUPLICATE');
  add(cb,'mileage','motorcycles','bike-A',bike,{ride,previousRide:ride},bike,'NONE','DUPLICATE');
}
add('raw-ride','session','ride_sessions','ride-A',null,
  {command:'START',clientRideId:'ride-A',startedAt:now,recordedAt:now,distanceKm:null,durationSeconds:null},
  {clientRideId:'ride-A',ownerId:'owner-A',motorcycleId:'bike-A',state:'ACTIVE',startedAt:now,distanceKm:0,durationSeconds:0,
    stoppedAt:null,discardAt:null,deletedAt:null,purgeAt:null,updatedAt:now});
add('raw-ride','saved-ride','rides','ride-A',null,{session,endedAt:now},ride);
add('raw-ride','mileage','motorcycles','bike-A',bike,{session},
  {id:'bike-A',ownerId:'owner-A',currentMileage:112,revision:3},'UPDATE');
add('raw-ride','discard-audit','ride_attempt_audit','audit-A',null,{id:'audit-A',session},
  {id:'audit-A',clientRideId:'ride-A',ownerId:'owner-A',motorcycleId:'bike-A',event:'DISCARDED',startedAt:now,
    discardedAt:now,distanceKm:12,durationSeconds:20,reason:'rider_discarded'});
const profile={...bike,configurationId:'config-A',nickname:'old',color:null,description:null,plateNumber:null,vin:null};
add('sync-mutate','profile','motorcycles','bike-A',profile,{patch:{nickname:'new'},requestClearEpoch:4},
  {...profile,nickname:'new',revision:3},'UPDATE');
add('sync-mutate','profile-audit','motorcycle_profile_change_events','change-A',null,
  {id:'change-A',field:'nickname',beforeValue:'old',afterValue:'new',reason:null,revision:3},
  {id:'change-A',motorcycleId:'bike-A',ownerId:'owner-A',actorId:'owner-A',fieldName:'nickname',beforeValue:'old',afterValue:'new',reason:null,revision:3});
add('sync-mutate','schedule','maintenance_schedules','schedule-A',null,
  {operation:'INSERT',id:'schedule-A',name:'Oil',mileageInterval:5000,timeIntervalDays:180,requestClearEpoch:4},
  {id:'schedule-A',motorcycleId:'bike-A',name:'Oil',mileageInterval:5000,timeIntervalDays:180});
add('sync-clear','epoch','sync_owner_state','owner-A',{ownerId:'owner-A',clearEpoch:4},{},{ownerId:'owner-A',clearEpoch:5},'UPDATE');
add('sync-clear','motorcycle-tombstone','motorcycles','bike-A',
  {id:'bike-A',ownerId:'owner-A',revision:2,deletedAt:null,purgeAt:null,updatedAt:now},{eligible:true},
  {id:'bike-A',ownerId:'owner-A',revision:3,deletedAt:now,purgeAt:'2026-11-06T12:00:00.000Z',updatedAt:now},'UPDATE');
add('sync-clear','entity-tombstone','sync_entities','ride-A',
  {ownerId:'owner-A',entityType:'ride',entityId:'ride-A',revision:2,clearEpoch:4,deletedAt:null,updatedAt:now},{eligible:true},
  {ownerId:'owner-A',entityType:'ride',entityId:'ride-A',revision:3,clearEpoch:5,deletedAt:now,updatedAt:now},'UPDATE');
// Literal keys: never call the validator's receipt helper to build expected keys.
for(const [cb,key] of [['sync-mutate','op-A'],['sync-clear','op-A'],['raw-ride','op-A'],
  ['motorcycle-create','motorcycle-create:op-A'],['legacy-ride-create','ride-create:op-A']]){
  const receipt={ownerId:'owner-A',operationId:key,requestHash:hash,status:'applied',response:null};
  add(cb,'receipt','sync_operations',key,null,{response:null},receipt);
  add(cb,'receipt','sync_operations',key,receipt,{response:null},receipt,'NONE','REPLAY');
  add(cb,'publication','sync_publication','bike-A',null,
    {entityType:'motorcycle',entityId:'bike-A',revision:3,clearEpoch:4,deletedAt:null},
    {ownerId:'owner-A',entityType:'motorcycle',entityId:'bike-A',revision:3,clearEpoch:4,deletedAt:null,operation:'upsert'});
}
function check(name,fn){fn();checks++;console.log(`PASS ${name}`);}
for(const [n,{expected:e,candidate:r}] of cases.entries()){
  const name=`${n+1}:${e.callback}/${e.effectType}/${e.scenario}`;
  check(name,()=>assert.deepEqual(validate(e,r),{status:'EXPECTED_EFFECT_VALID',callback:e.callback,
    effectType:e.effectType,expectedOperation:r.expectedOperation,observed:false,nativeProofVerified:false}));
  const mutations={
    missing:x=>{delete x.expectedMutation;},
    wrongEffect:x=>{x.effectType='UNKNOWN';},
    identity:x=>{x.identityRelation.entityId='wrong';},
    motorcycle:x=>{x.identityRelation.motorcycleId='wrong';},
    owner:x=>{x.ownershipRelation.ownerId='wrong';},
    epoch:x=>{x.ownershipRelation.ownershipEpoch='wrong';},
    mileage:x=>{x.expectedMutation.after={currentMileage:999};},
    history:x=>{x.resource='motorcycle_history_events';},
    privacy:x=>{x.resource='motorcycle_passport_shares';},
    inventedY:x=>{x.resource='fabricated_sync_change';},
    receipt:x=>{x.resource='fabricated_receipt';},
    Health:x=>{x.resource='health_snapshots';},
    crossCallback:x=>{x.callback='another-callback';},
    arbitraryUnchanged:x=>{x.expectedMutation={before:{arbitrary:true},after:{arbitrary:true}};x.expectedOperation='NONE';},
    extra:x=>{x.extra=true;},
    native:x=>{x.observed=true;},
    nullLoss:x=>{x.expectedMutation.before='';},
  };
  for(const [label,mutate] of Object.entries(mutations))check(`${name}/${label}`,()=>{
    const bad=structuredClone(r);mutate(bad);assert.throws(()=>validate(e,bad));
  });
  check(`${name}/duplicate`,()=>assert.throws(()=>validateSet([e,e],[r,r]),/DUPLICATE_EFFECT/));
  check(`${name}/absent-row`,()=>assert.throws(()=>validateSet([e],[]),/EFFECT_COUNT/));
  check(`${name}/inherited`,()=>assert.throws(()=>validate(e,Object.assign(Object.create(r),r)),/PLAIN_RECORD/));
  check(`${name}/hidden-extra`,()=>{const bad=structuredClone(r);Object.defineProperty(bad,'hidden',{value:1});assert.throws(()=>validate(e,bad),/ROW_SCHEMA/);});
  check(`${name}/symbol-extra`,()=>{const bad=structuredClone(r);bad[Symbol('extra')]=1;assert.throws(()=>validate(e,bad),/SYMBOL_FIELD_FORBIDDEN/);});
  check(`${name}/unknown-input`,()=>{const bad=structuredClone(e);bad.input.fabricated=true;assert.throws(()=>validate(bad,r));});
  check(`${name}/coercion`,()=>{const bad=structuredClone(e);bad.context.clearEpoch='4';assert.throws(()=>validate(bad,r),/NUMBER_REQUIRED/);});
  if(e.effectType==='receipt'&&e.scenario==='FRESH'){
    for(const field of ['operationId','ownerId','requestHash'])check(`${name}/receipt-${field}`,()=>{
      const bad=structuredClone(r);bad.expectedMutation.after[field]='wrong';assert.throws(()=>validate(e,bad));
    });
  }
}
check('fixture-only module graph',()=>{
  const path=require('node:path');
  const allowed=new Set(['row-effect-check.cjs','domain-effects.cjs','proof-boundary.cjs',
    'rows/core.cjs','rows/index.cjs','rows/receipt.cjs','rows/motorcycle.cjs','rows/legacy.cjs',
    'rows/raw.cjs','rows/sync.cjs','rows/clear.cjs','rows/publication.cjs']);
  for(const key of Object.keys(require.cache))assert(allowed.has(path.relative(__dirname,key)),'NON_FIXTURE_MODULE');
});
console.log(`COMPLETE: ${checks} independent row-effect checks; ${cases.length} literal positives; EXPECTED only; native BLOCKED`);
