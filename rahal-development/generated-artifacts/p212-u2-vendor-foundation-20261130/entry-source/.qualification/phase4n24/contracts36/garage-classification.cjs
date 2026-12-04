const c=require('../rows/core.cjs');
// Caller supplies canonical owner-filtered, createdAt/id ordered baselines.
function validateClassification(i,a){
  c.exact(i,['callback','ownerId','purchasedSlots','now','bikes']);
  c.assert(['sync-mutate','motorcycle-create','legacy-ride-create'].includes(i.callback),'NO_CLASSIFICATION_WRITER');
  c.text(i.ownerId);c.integer(i.purchasedSlots);c.time(i.now);c.assert(Array.isArray(i.bikes));
  const ids=new Set();let previous=null,owned=0;
  const rows=i.bikes.map(b=>{
    c.exact(b,['id','ownerId','createdAt','garageAccessType','updatedAt']);c.text(b.id);c.time(b.createdAt);c.time(b.updatedAt);
    c.assert.equal(b.ownerId,i.ownerId,'CLASSIFICATION_OWNER');c.assert(!ids.has(b.id),'DUPLICATE_BIKE');ids.add(b.id);
    c.assert([null,'OWNED','SUBSCRIPTION_ONLY'].includes(b.garageAccessType),'CLASSIFICATION');
    const order=[Date.parse(b.createdAt),b.id];
    if(previous)c.assert(order[0]>previous[0]||(order[0]===previous[0]&&order[1]>previous[1]),'SOURCE_ORDER');
    previous=order;return {...b};
  });
  const writes=[];
  for(const b of rows){
    if(b.garageAccessType!==null){if(b.garageAccessType==='OWNED')owned++;continue;}
    const type=owned<1+i.purchasedSlots?'OWNED':'SUBSCRIPTION_ONLY';
    writes.push({id:b.id,before:null,after:type,updatedAt:i.now});
    b.garageAccessType=type;b.updatedAt=i.now;if(type==='OWNED')owned++;
  }
  for(const b of rows){
    if(owned>=1+i.purchasedSlots)break;
    if(b.garageAccessType!=='SUBSCRIPTION_ONLY')continue;
    writes.push({id:b.id,before:'SUBSCRIPTION_ONLY',after:'OWNED',updatedAt:i.now});
    b.garageAccessType='OWNED';b.updatedAt=i.now;owned++;
  }
  c.exact(a,['callback','ownerId','writes','after']);c.json(a);
  c.assert.deepEqual(a,{callback:i.callback,ownerId:i.ownerId,writes,after:rows},'CLASSIFICATION_EFFECT');
  return {status:'EXPECTED_CLASSIFICATION_VALID',nativeProofVerified:false};
}
module.exports={validateClassification};
