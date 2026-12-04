const c=require('./core.cjs'), motorcycle=require('./motorcycle.cjs'), legacy=require('./legacy.cjs'),
  raw=require('./raw.cjs'), sync=require('./sync.cjs'), clear=require('./clear.cjs'),
  receipt=require('./receipt.cjs'), publication=require('./publication.cjs');
// Explicit callback maps. No wildcard resource or effect fallback.
const contracts={
  'motorcycle-create':{motorcycle:motorcycle.motorcycle,ownership:motorcycle.ownership,
    'initial-mileage':motorcycle.initialMileage,'knowledge-profile':motorcycle.profile,
    'initial-service':motorcycle.initialService,publication,receipt},
  'legacy-ride-create':{ride:legacy.ride,mileage:legacy.mileage,publication,receipt},
  'raw-ride':{session:raw.session,'saved-ride':raw.savedRide,mileage:raw.mileage,'discard-audit':raw.discardAudit,publication,receipt},
  'sync-mutate':{profile:sync.profile,'profile-audit':sync.profileAudit,schedule:sync.schedule,
    ride:legacy.ride,mileage:legacy.mileage,publication,receipt},
  'sync-clear':{epoch:clear.epoch,'motorcycle-tombstone':clear.motorcycleTombstone,
    'entity-tombstone':clear.entityTombstone,publication,receipt},
};
function validateRowEffect(expectation,candidate){
  c.context(expectation);
  c.assert(Object.hasOwn(contracts,expectation.callback),'CALLBACK_NOT_SUPPORTED');
  const map=contracts[expectation.callback];
  c.assert(Object.hasOwn(map,expectation.effectType),'EFFECT_NOT_SUPPORTED');
  const expected=map[expectation.effectType](expectation);
  c.exact(candidate,Object.keys(expected));c.json(candidate);
  c.assert.deepEqual(candidate,expected,'ROW_EFFECT_MISMATCH');
  return Object.freeze({status:'EXPECTED_EFFECT_VALID',callback:expectation.callback,
    effectType:expectation.effectType,expectedOperation:expected.expectedOperation,observed:false,nativeProofVerified:false});
}
function validateRowEffectSet(expectations,candidates){
  c.assert(Array.isArray(expectations)&&Array.isArray(candidates),'EFFECT_ARRAY_REQUIRED');
  c.assert.equal(candidates.length,expectations.length,'EFFECT_COUNT');
  const keys=new Set();
  return expectations.map((e,i)=>{
    const result=validateRowEffect(e,candidates[i]);
    const key=JSON.stringify([candidates[i].callback,candidates[i].effectType,candidates[i].resource,candidates[i].identityRelation.entityId]);
    c.assert(!keys.has(key),'DUPLICATE_EFFECT');keys.add(key);return result;
  });
}
module.exports={validateRowEffect,validateRowEffectSet};
