'use strict';
// EXPECTED-only input relationships. Never imports application validators.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const c=require('../rows/core.cjs');
const rideFields=['startedAt','endedAt','distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh',
  'route','startLocation','endLocation','syncStatus','clientRequestId'];
const numeric=new Set(['distanceKm','durationSeconds','averageSpeedKmh','maxSpeedKmh']);
function canonicalBody(value){
  c.json(value);
  function encode(v){
    if(v===null||typeof v!=='object')return JSON.stringify(v);
    if(Array.isArray(v))return '['+v.map(encode).join(',')+']';
    return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+encode(v[k])).join(',')+'}';
  }
  return encode(value);
}
function bodyHash(value){return createHash('sha256').update(canonicalBody(value)).digest('hex');}
function normalizeRideItem(value){
  if(value instanceof Date){
    assert(Number.isFinite(value.getTime()),'INVALID_DATE');
    return value.toISOString();
  }
  if(Array.isArray(value))return value.map(normalizeRideItem);
  if(value===null||typeof value!=='object')return value;
  c.exact(value,Object.keys(value));
  const ordered=Object.create(null);
  // Ride-semantic nested keys use locale ordering, unlike request hashing.
  for(const key of Object.keys(value).sort((a,b)=>a.localeCompare(b)))ordered[key]=normalizeRideItem(value[key]);
  return ordered;
}
function rideSemanticText(value){
  c.exact(value,Object.keys(value));
  const normalized={};
  for(const field of rideFields){
    const v=value[field]===undefined?(field==='syncStatus'?'synced':null):value[field];
    if(numeric.has(field)&&v!==null){
      const n=Number(v);
      assert(Number.isFinite(n),'SEMANTIC_INPUT_REQUIRES_VALID_NUMERIC');
      normalized[field]=field==='durationSeconds'?String(n):n.toFixed(1);
    }else normalized[field]=normalizeRideItem(v);
  }
  return JSON.stringify(normalized);
}
function finalized(ride){
  if(ride===null||ride===undefined)return false;
  if(ride.endedAt!==null&&ride.endedAt!==undefined)return true;
  const status=String(ride.syncStatus??'synced').toLowerCase();
  return !['active','pending','recording','in_progress','in-progress'].includes(status);
}
function validateMileageDecision(input,actual){
  c.exact(input,['callback','inserted','previous','next','distanceKm']);
  assert(['sync-mutate','legacy-ride-create'].includes(input.callback),'MILEAGE_CALLBACK');
  assert.equal(typeof input.inserted,'boolean');
  c.json(input.previous);c.json(input.next);c.json(input.distanceKm);
  if(input.callback==='legacy-ride-create'&&!input.inserted){
    // The route does not invoke incrementMileage for createRideOnce duplicate.
    assert.equal(actual,false,'DUPLICATE_MILEAGE');
    return {dataClass:'EXPECTED',nativeProofVerified:false};
  }
  const positive=Number.isFinite(Number(input.distanceKm))&&Number(input.distanceKm)>0;
  const transition=input.inserted?finalized(input.next??{syncStatus:'synced'}):
    !finalized(input.previous)&&finalized(input.next);
  assert.equal(actual,positive&&transition,'MILEAGE_DECISION');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
function validateSemanticDuplicate(prepared,persisted,actual){
  assert.equal(typeof actual,'boolean');
  assert.equal(actual,rideSemanticText(prepared)===rideSemanticText(persisted),'SEMANTIC_DUPLICATE');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={canonicalBody,bodyHash,rideSemanticText,validateMileageDecision,validateSemanticDuplicate};
