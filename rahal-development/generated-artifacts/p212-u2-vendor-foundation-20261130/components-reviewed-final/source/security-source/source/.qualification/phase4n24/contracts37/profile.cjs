const c=require('../rows/core.cjs');
const {validateGenerated}=require('./generated.cjs');
const fields=['nickname','color','description','plateNumber','vin'];
function validateProfile(i,a){
  c.exact(i,['callback','operationId','ownerId','motorcycleId','before','patch','revision','generations','captures']);
  c.assert.equal(i.callback,'sync-mutate');for(const k of ['operationId','ownerId','motorcycleId'])c.text(i[k]);
  c.exact(i.before,fields);c.exact(i.patch,Object.keys(i.patch));c.integer(i.revision);c.json(i.patch);
  for(const key of Object.keys(i.patch))c.assert([...fields,'reason'].includes(key),'PROFILE_FIELD');
  for(const key of fields){
    c.assert(i.before[key]===null||typeof i.before[key]==='string','BASELINE_PROFILE');
    if(!Object.hasOwn(i.patch,key))continue;
    const v=i.patch[key];c.assert(v===null||typeof v==='string','PROFILE_TYPE');
    if(typeof v==='string')c.assert(v.length<=(key==='description'?2000:200),'PROFILE_LENGTH');
    if(key==='vin'&&typeof v==='string'&&v.trim())c.assert(/^[A-HJ-NPR-Z0-9]{11,17}$/i.test(v.trim()),'VIN');
  }
  const changed=fields.filter(k=>Object.hasOwn(i.patch,k)&&String(i.patch[k]??'')!==String(i.before[k]??''));
  c.exact(i.captures,changed);
  const uses=changed.map(k=>({capture:i.captures[k].capture,operation:i.operationId,kind:'audit-id',value:i.captures[k].id}));
  for(const k of changed)c.exact(i.captures[k],['capture','id']);
  validateGenerated(i.generations,uses);
  const after={...i.before};for(const k of fields)if(Object.hasOwn(i.patch,k))after[k]=i.patch[k];
  const audit=changed.map(k=>({id:i.captures[k].id,motorcycleId:i.motorcycleId,ownerId:i.ownerId,actorId:i.ownerId,fieldName:k,
    beforeValue:i.before[k],afterValue:i.patch[k],reason:typeof i.patch.reason==='string'?i.patch.reason.slice(0,500):null,revision:i.revision}));
  c.exact(a,['profile','profileAudit']);c.json(a);
  c.assert.deepEqual(a,{profile:{before:i.before,after},profileAudit:audit},'PROFILE_AUDIT_MANIFEST');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateProfile};
