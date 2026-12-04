const c=require('../rows/core.cjs');
const {validateClassification}=require('../contracts36/garage-classification.cjs');
function validateGarage(i,a){
  c.exact(i,['callback','branch','classification','includedEntitlement','now']);
  c.exact(a,['classification','includedEntitlement']);
  const paths={
    'sync-mutate':['CHILD','PROFILE','DELETE','CREATE'],
    'motorcycle-create':['CREATE','EXISTING'],
    'legacy-ride-create':['INSERT','DUPLICATE'],
    'raw-ride':[],'sync-clear':[],
  };
  c.assert(Object.hasOwn(paths,i.callback),'GARAGE_CALLBACK');
  if(i.branch==='REPLAY'||paths[i.callback].length===0){
    c.assert.equal(i.classification,null);c.assert.equal(i.includedEntitlement,null);
    c.assert.equal(a.classification,null);c.assert.equal(a.includedEntitlement,null,'UNRELATED_GARAGE_EFFECT');
    return {dataClass:'EXPECTED',nativeProofVerified:false};
  }
  c.assert(paths[i.callback].includes(i.branch),'GARAGE_BRANCH');
  c.assert.equal(i.classification.callback,i.callback);validateClassification(i.classification,a.classification);
  const capacity=i.callback==='motorcycle-create'||(i.callback==='sync-mutate'&&i.branch==='CREATE');
  if(!capacity){c.assert.equal(i.includedEntitlement,null);c.assert.equal(a.includedEntitlement,null);}
  else{
    c.exact(i.includedEntitlement,['existing']);c.assert(typeof i.includedEntitlement.existing==='boolean');c.time(i.now);
    const owner=i.classification.ownerId;
    const row={id:`billing-entitlement:${owner}:included_garage`,userId:owner,kind:'included_garage',sourceType:'SYSTEM',sourceId:owner,quantity:1,status:'ACTIVE',validUntil:null,updatedAt:i.now};
    c.assert.deepEqual(a.includedEntitlement,i.includedEntitlement.existing?null:row,'INCLUDED_ENTITLEMENT');
  }
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateGarage};
