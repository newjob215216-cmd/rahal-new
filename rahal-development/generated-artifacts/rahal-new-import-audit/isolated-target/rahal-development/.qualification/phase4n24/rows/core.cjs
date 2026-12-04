const assert = require('node:assert/strict');
const { own, preparation } = require('../proof-boundary.cjs');
function exact(value, fields) {
  own(value, fields);
  assert(Reflect.ownKeys(value).every(k=>typeof k==='string'),'SYMBOL_FIELD_FORBIDDEN');
  assert.deepEqual(Reflect.ownKeys(value).sort(), [...fields].sort(), 'ROW_SCHEMA');
  assert(Object.values(Object.getOwnPropertyDescriptors(value)).every(d=>d.enumerable),'HIDDEN_FIELD_FORBIDDEN');
}
function text(v) { assert(typeof v === 'string' && v.length > 0, 'TEXT_REQUIRED'); }
function number(v) { assert(typeof v === 'number' && Number.isFinite(v) && v >= 0, 'NUMBER_REQUIRED'); }
function integer(v) { number(v); assert(Number.isSafeInteger(v), 'INTEGER_REQUIRED'); }
function time(v) { text(v); assert(Number.isFinite(Date.parse(v)), 'TIME_REQUIRED'); }
function json(v) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return;
  if (typeof v === 'number') { assert(Number.isFinite(v), 'JSON_NUMBER'); return; }
  if (Array.isArray(v)) {
    assert.equal(Object.getPrototypeOf(v),Array.prototype,'PLAIN_ARRAY_REQUIRED');
    assert.equal(Reflect.ownKeys(v).length,v.length+1,'DENSE_ARRAY_REQUIRED');
    for(let i=0;i<v.length;i++){
      const d=Object.getOwnPropertyDescriptor(v,String(i));
      assert(d&&Object.hasOwn(d,'value')&&d.enumerable,'ARRAY_DATA_REQUIRED');json(d.value);
    }
    return;
  }
  exact(v,Object.keys(v)); for (const item of Object.values(v)) json(item);
}
function context(e) {
  exact(e, ['dataClass','observed','callback','effectType','scenario','context','before','input']);
  preparation(e); assert.equal(e.dataClass,'EXPECTED','EXPECTED_CONTRACT_REQUIRED');
  for (const key of ['callback','effectType']) text(e[key]);
  assert(['FRESH','DUPLICATE','REPLAY','ROLLBACK'].includes(e.scenario),'SCENARIO');
  exact(e.context,['ownerId','motorcycleId','ownershipEpoch','operationId','requestHash','clearEpoch','now']);
  for(const k of ['ownerId','motorcycleId','ownershipEpoch']) text(e.context[k]);
  if(e.context.operationId!==null)text(e.context.operationId);
  assert(typeof e.context.requestHash==='string' && /^[0-9a-f]{64}$/.test(e.context.requestHash),'HASH_REQUIRED');
  integer(e.context.clearEpoch);time(e.context.now);json(e.before);
}
function finish(e,resource,operation,id,after) {
  json(after);
  return {dataClass:'EXPECTED',observed:false,callback:e.callback,effectType:e.effectType,
    resource,expectedOperation:operation,
    identityRelation:{motorcycleId:e.context.motorcycleId,entityId:id},
    ownershipRelation:{ownerId:e.context.ownerId,ownershipEpoch:e.context.ownershipEpoch},
    expectedMutation:{before:e.before,after},
    expectedNonMutation:['Health','unlisted-resources']};
}
function unchanged(e,resource,id) { return finish(e,resource,'NONE',id,e.before); }
function active(e) { return e.scenario === 'FRESH'; }
function row(value,fields) { exact(value,fields);json(value); }
function newRow(e,resource,id,after) {
  if(!active(e)) return unchanged(e,resource,id);
  assert.equal(e.before,null,'INSERT_REQUIRES_ABSENCE');
  return finish(e,resource,'INSERT',id,after);
}
function identity(e,r) { assert.equal(r.motorcycleId,e.context.motorcycleId,'MOTORCYCLE_RELATION'); }
function update(e,resource,id,after) {
  return active(e)?finish(e,resource,'UPDATE',id,after):unchanged(e,resource,id);
}
module.exports={assert,exact,text,number,integer,time,json,context,finish,unchanged,active,row,newRow,identity,update};
